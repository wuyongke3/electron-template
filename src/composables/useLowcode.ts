import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import type { ActivityItem, BootstrapData, LowCodeProject, LowCodeWidget, PageLayout, QueryResult, TableMeta, WidgetProps, WidgetType } from '../types/lowcode'

export type Area = 'workspace' | 'builder' | 'data' | 'flows' | 'activity'
export interface PaletteItem { type: WidgetType; name: string; description: string; icon: string }

export const navItems: Array<{ id: Area; label: string; icon: string }> = [
  { id: 'workspace', label: '应用工作台', icon: 'home' },
  { id: 'builder', label: '页面设计', icon: 'apps' },
  { id: 'data', label: '数据模型', icon: 'database' },
  { id: 'flows', label: '自动化流程', icon: 'flow' },
  { id: 'activity', label: '运行日志', icon: 'activity' },
]

export const paletteGroups: Array<{ name: string; items: PaletteItem[] }> = [
  { name: '基础组件', items: [
    { type: 'heading', name: '标题', description: '页面标题与说明', icon: 'heading' },
    { type: 'text', name: '文本', description: '段落与提示信息', icon: 'text' },
    { type: 'button', name: '按钮', description: '触发操作或流程', icon: 'button' },
    { type: 'divider', name: '分割线', description: '划分内容区域', icon: 'divider' },
  ] },
  { name: '表单组件', items: [
    { type: 'input', name: '输入框', description: '单行文本录入', icon: 'input' },
    { type: 'select', name: '下拉选择', description: '选项列表选择', icon: 'select' },
  ] },
  { name: '数据展示', items: [
    { type: 'stat', name: '指标卡', description: '突出显示关键指标', icon: 'chart' },
    { type: 'table', name: '数据表格', description: '展示结构化数据', icon: 'table' },
    { type: 'image', name: '图片', description: '图片与素材占位', icon: 'image' },
  ] },
]

function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T }
function makeId(prefix: string) { return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` }

function widgetDefaults(type: WidgetType): Omit<LowCodeWidget, 'id' | 'type' | 'x' | 'y'> {
  const common = { name: '组件', w: 240, h: 60, props: {} as WidgetProps }
  const map: Record<WidgetType, Omit<LowCodeWidget, 'id' | 'type' | 'x' | 'y'>> = {
    heading: { ...common, name: '页面标题', w: 420, h: 72, props: { text: '页面标题', description: '添加一句清晰的页面说明', fontSize: 28, align: 'left' } },
    text: { ...common, name: '文本', w: 360, h: 64, props: { text: '在这里输入一段说明文字。', fontSize: 14, align: 'left' } },
    button: { ...common, name: '按钮', w: 144, h: 44, props: { text: '确认操作', variant: 'primary', accent: '#665cf6', radius: 10 } },
    input: { ...common, name: '输入框', w: 320, h: 72, props: { text: '字段名称', placeholder: '请输入内容', radius: 9 } },
    select: { ...common, name: '下拉选择', w: 240, h: 72, props: { text: '选择类型', options: '选项一,选项二,选项三', radius: 9 } },
    table: { ...common, name: '数据表格', w: 720, h: 290, props: { columns: ['客户名称', '联系人', '状态', '更新时间'], accent: '#665cf6', radius: 12 } },
    stat: { ...common, name: '数据指标', w: 260, h: 122, props: { text: '数据指标', value: '12,860', trend: '+12.8%', accent: '#665cf6', radius: 12 } },
    image: { ...common, name: '图片', w: 360, h: 190, props: { text: '图片素材', description: '点击属性面板配置素材', radius: 12, accent: '#665cf6' } },
    divider: { ...common, name: '分割线', w: 460, h: 24, props: { accent: '#e7e8ef' } },
  }
  return clone(map[type])
}

function createWidget(type: WidgetType, x: number, y: number, overrides: Partial<LowCodeWidget> = {}): LowCodeWidget {
  const defaults = widgetDefaults(type)
  return { id: makeId('widget'), type, x, y, ...defaults, ...overrides, props: { ...defaults.props, ...(overrides.props || {}) } }
}

function createTemplateLayout(template: 'dashboard' | 'form' | 'blank'): PageLayout {
  const layout: PageLayout = { version: 1, pageName: '首页', canvas: { width: 960, height: 720, background: '#f7f8fb' }, widgets: [] }
  if (template === 'blank') return layout
  layout.widgets.push(createWidget('heading', 48, 42, { props: { text: template === 'form' ? '信息登记' : '业务数据概览', description: template === 'form' ? '请填写并提交以下信息' : '实时掌握关键业务指标', fontSize: 28 } }))
  if (template === 'form') {
    layout.widgets.push(
      createWidget('input', 48, 140, { props: { text: '姓名', placeholder: '请输入姓名', required: true } }),
      createWidget('input', 388, 140, { props: { text: '联系电话', placeholder: '请输入手机号码' } }),
      createWidget('select', 48, 238, { w: 320, props: { text: '业务类型', options: '咨询,建议,投诉,其他' } }),
      createWidget('button', 48, 350, { w: 160, props: { text: '提交信息', accent: '#665cf6' } }),
    )
  } else {
    layout.widgets.push(
      createWidget('stat', 48, 132, { props: { text: '本月新增', value: '2,408', trend: '+12.8%', accent: '#665cf6' } }),
      createWidget('stat', 326, 132, { props: { text: '待处理', value: '126', trend: '-3.2%', accent: '#20b486' } }),
      createWidget('stat', 604, 132, { w: 308, props: { text: '成交金额', value: '¥486,920', trend: '+8.6%', accent: '#f59e0b' } }),
      createWidget('table', 48, 286, { w: 864, props: { columns: ['业务编号', '客户名称', '金额', '状态', '更新时间'], accent: '#665cf6' } }),
    )
  }
  return layout
}

function fallbackBootstrap(): BootstrapData {
  const stored = localStorage.getItem('formix-projects')
  const saved = stored ? JSON.parse(stored) as LowCodeProject[] : []
  if (saved.length) return { projects: saved, activities: [], databasePath: '浏览器演示模式 · localStorage' }
  const createdAt = new Date().toISOString()
  return { projects: [{ id: 'demo_crm', name: '客户管理系统', description: '统一管理客户资料、跟进记录与销售机会', status: 'published', category: '客户运营', layout: createTemplateLayout('dashboard'), createdAt, updatedAt: createdAt }], activities: [], databasePath: '浏览器演示模式 · localStorage' }
}

export function useLowcode() {
  const loading = ref(true)
  const projects = ref<LowCodeProject[]>([])
  const activities = ref<ActivityItem[]>([])
  const databasePath = ref('')
  const activeArea = ref<Area>('builder')
  const currentProjectId = ref('')
  const selectedWidgetId = ref('')
  const paletteSearch = ref('')
  const paletteTab = ref<'components' | 'pages'>('components')
  const inspectorTab = ref<'properties' | 'events'>('properties')
  const selectedTableId = ref('')
  const zoom = ref(0.78)
  const dirty = ref(false)
  const saving = ref(false)
  const showPreview = ref(false)
  const showCreateModal = ref(false)
  const showDeleteConfirm = ref(false)
  const createForm = reactive({ name: '', description: '', category: '业务应用', template: 'dashboard' as 'dashboard' | 'form' | 'blank' })
  const toast = reactive({ show: false, message: '', tone: 'success' as 'success' | 'info' | 'danger' })
  const canvasRef = ref<HTMLElement | null>(null)
  const historyStack = ref<PageLayout[]>([])
  const futureStack = ref<PageLayout[]>([])

  // ---- 数据模型状态 ----
  const tables = ref<TableMeta[]>([])
  const tableRows = ref<Record<string, unknown>[]>([])
  const tableColumns = ref<string[]>([])
  const tableTotal = ref(0)
  const tableLoading = ref(false)
  const tablePage = ref(0)
  const TABLE_PAGE_SIZE = 20
  const showRowEditor = ref(false)
  const editingRow = ref<Record<string, unknown> | null>(null)
  const newRowData = ref<Record<string, unknown>>({})

  const currentProject = computed(() => projects.value.find(project => project.id === currentProjectId.value))
  const selectedWidget = computed(() => currentProject.value?.layout.widgets.find(widget => widget.id === selectedWidgetId.value))
  const selectedTable = computed(() => tables.value.find(table => table.name === selectedTableId.value) ?? tables.value[0])
  const filteredGroups = computed(() => {
    const keyword = paletteSearch.value.trim().toLowerCase()
    if (!keyword) return paletteGroups
    return paletteGroups.map(group => ({ ...group, items: group.items.filter(item => `${item.name}${item.description}`.toLowerCase().includes(keyword)) })).filter(group => group.items.length)
  })
  const pageTitle = computed(() => {
    if (activeArea.value === 'workspace') return '应用工作台'
    if (activeArea.value === 'data') return '数据模型'
    if (activeArea.value === 'flows') return '自动化流程'
    if (activeArea.value === 'activity') return '运行日志'
    return currentProject.value?.name || '页面设计'
  })
  const publishedCount = computed(() => projects.value.filter(project => project.status === 'published').length)
  const totalWidgets = computed(() => projects.value.reduce((sum, project) => sum + project.layout.widgets.length, 0))

  function notify(message: string, tone: 'success' | 'info' | 'danger' = 'success') {
    toast.message = message; toast.tone = tone; toast.show = true
    window.setTimeout(() => { toast.show = false }, 2600)
  }

  async function bootstrap() {
    loading.value = true
    try {
      const result = window.lowcode ? await window.lowcode.bootstrap() : fallbackBootstrap()
      projects.value = result.projects; activities.value = result.activities; databasePath.value = result.databasePath
      currentProjectId.value = result.projects[0]?.id || ''
      await loadTables()
    } catch (error) {
      console.error(error)
      const result = fallbackBootstrap(); projects.value = result.projects; databasePath.value = result.databasePath
      notify('数据库连接失败，已进入演示模式', 'danger')
    } finally { loading.value = false }
  }

  /** 从 SQLite 加载所有用户表元信息；浏览器降级模式保留演示表结构。 */
  async function loadTables() {
    if (!window.lowcode?.listTables) {
      tables.value = []
      if (!selectedTableId.value) selectedTableId.value = tables.value[0]?.name || ''
      return
    }
    try {
      tables.value = await window.lowcode.listTables()
      if (tables.value.length && !selectedTableId.value) selectedTableId.value = tables.value[0].name
    } catch (error) {
      console.error('加载数据表列表失败:', error)
      tables.value = []
      if (!selectedTableId.value) selectedTableId.value = tables.value[0]?.name || ''
    }
  }

  /** 加载指定表的数据行。无 Electron 时静默降级为空列表。 */
  async function loadTableRows(tableName?: string) {
    const table = tableName || selectedTableId.value
    if (!table || !window.lowcode?.queryRows) {
      tableRows.value = []
      tableColumns.value = []
      tableTotal.value = 0
      return
    }
    tableLoading.value = true
    try {
      const result = await window.lowcode.queryRows(table, { limit: TABLE_PAGE_SIZE, offset: tablePage.value * TABLE_PAGE_SIZE })
      tableColumns.value = result.columns
      tableRows.value = result.rows
      tableTotal.value = result.total
    } catch (error) {
      console.error('加载表数据失败:', error)
      notify('加载数据失败', 'danger')
    } finally { tableLoading.value = false }
  }

  async function insertTableRow(data: Record<string, unknown>) {
    if (!selectedTableId.value || !window.lowcode?.insertRow) return false
    try {
      await window.lowcode.insertRow({ table: selectedTableId.value, data })
      notify('记录已添加')
      await loadTableRows()
      await loadTables()
      return true
    } catch (error) {
      console.error(error); notify('添加失败', 'danger'); return false
    }
  }

  async function updateTableRow(id: unknown, data: Record<string, unknown>) {
    if (!selectedTableId.value || !window.lowcode?.updateRow) return false
    try {
      await window.lowcode.updateRow({ table: selectedTableId.value, id, data })
      notify('记录已更新')
      await loadTableRows()
      await loadTables()
      return true
    } catch (error) {
      console.error(error); notify('更新失败', 'danger'); return false
    }
  }

  async function deleteTableRow(id: unknown) {
    if (!selectedTableId.value || !window.lowcode?.deleteRow) return false
    try {
      await window.lowcode.deleteRow(selectedTableId.value, id)
      notify('记录已删除', 'info')
      await loadTableRows()
      await loadTables()
      return true
    } catch (error) {
      console.error(error); notify('删除失败', 'danger'); return false
    }
  }

  async function loadWidgetData(widget: LowCodeWidget): Promise<QueryResult | null> {
    const dataSource = widget.props.dataSource
    if (!dataSource?.table || !window.lowcode?.queryRows) return null
    try {
      return await window.lowcode.queryRows(dataSource.table, {
        columns: dataSource.columns, where: dataSource.where, orderBy: dataSource.orderBy,
        limit: dataSource.limit || 10, mode: dataSource.mode,
      })
    } catch { return null }
  }

  async function submitFormToTable(buttonWidget: LowCodeWidget) {
    const target = buttonWidget.props.submitTo
    if (!target?.table || !currentProject.value || (!window.lowcode?.submitForm && !window.lowcode?.insertRow)) return
    const mapping = target.fieldMapping || {}
    const targetMeta = tables.value.find(table => table.name === target.table)
    const normalize = (value: string) => value.trim().toLowerCase().replace(/[\s_-]+/g, '')
    const aliases: Record<string, string[]> = {
      name: ['姓名', '名称', '客户名称', '客户名'], contact: ['联系人', '联系人姓名'], phone: ['电话', '联系电话', '手机', '手机号', '手机号码'],
      title: ['标题', '工单标题', '问题标题'], priority: ['优先级'], assignee: ['处理人', '负责人', '经办人'], status: ['状态', '业务类型'],
      order_no: ['订单编号', '订单号'], amount: ['金额', '订单金额'], owner: ['负责人', '所属人'],
    }
    const data: Record<string, unknown> = {}
    for (const widget of currentProject.value.layout.widgets) {
      if (widget.type !== 'input' && widget.type !== 'select') continue
      const label = String(widget.props.text || widget.name || '')
      const normalizedLabel = normalize(label)
      const byDescription = targetMeta?.fields.find(field => normalize(field.description) === normalizedLabel)
      const byName = targetMeta?.fields.find(field => normalize(field.name) === normalizedLabel)
      const byAlias = targetMeta?.fields.find(field => aliases[field.name]?.some(alias => normalize(alias) === normalizedLabel))
      const mappedName = mapping[widget.id]
      const fieldName = targetMeta?.fields.find(field => field.name === mappedName)?.name || byDescription?.name || byName?.name || byAlias?.name
      if (fieldName) data[fieldName] = widget.props.value || ''
    }
    if (!Object.keys(data).length) {
      notify('未找到可提交的表单字段', 'info')
      return
    }
    try {
      if (window.lowcode.submitForm) await window.lowcode.submitForm({ table: target.table, data })
      else await window.lowcode.insertRow({ table: target.table, data })
      notify('表单数据已提交')
    } catch (error) {
      console.error(error); notify('提交失败', 'danger')
    }
  }
  function navigate(area: Area) { activeArea.value = area }
  function openBuilder(projectId: string) {
    currentProjectId.value = projectId; activeArea.value = 'builder'; selectedWidgetId.value = ''; dirty.value = false
    historyStack.value = []; futureStack.value = []
  }
  function pushHistory() {
    if (!currentProject.value) return
    historyStack.value.push(clone(currentProject.value.layout)); if (historyStack.value.length > 30) historyStack.value.shift(); futureStack.value = []
  }
  function undo() {
    if (!currentProject.value || !historyStack.value.length) return
    futureStack.value.push(clone(currentProject.value.layout)); currentProject.value.layout = historyStack.value.pop()!; selectedWidgetId.value = ''; dirty.value = true
  }
  function redo() {
    if (!currentProject.value || !futureStack.value.length) return
    historyStack.value.push(clone(currentProject.value.layout)); currentProject.value.layout = futureStack.value.pop()!; selectedWidgetId.value = ''; dirty.value = true
  }

  function startPaletteDrag(event: DragEvent, type: WidgetType) {
    event.dataTransfer?.setData('application/formix-widget', type)
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
  }
  function addWidget(type: WidgetType, x?: number, y?: number) {
    if (!currentProject.value) return
    pushHistory()
    const index = currentProject.value.layout.widgets.length
    const widget = createWidget(type, x ?? 52 + (index % 4) * 22, y ?? 46 + (index % 6) * 34)
    currentProject.value.layout.widgets.push(widget); selectedWidgetId.value = widget.id; dirty.value = true
  }
  function onCanvasDrop(event: DragEvent) {
    const type = event.dataTransfer?.getData('application/formix-widget') as WidgetType
    if (!type || !canvasRef.value) return
    const rect = canvasRef.value.getBoundingClientRect(); const widget = widgetDefaults(type)
    const x = Math.max(0, Math.min(960 - widget.w, (event.clientX - rect.left) / zoom.value - widget.w / 2))
    const y = Math.max(0, Math.min(720 - widget.h, (event.clientY - rect.top) / zoom.value - 20))
    addWidget(type, Math.round(x / 8) * 8, Math.round(y / 8) * 8)
  }

  let moveState: { widget: LowCodeWidget; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null = null
  function startWidgetMove(event: PointerEvent, widget: LowCodeWidget) {
    event.preventDefault(); event.stopPropagation(); selectedWidgetId.value = widget.id; pushHistory()
    moveState = { widget, startX: event.clientX, startY: event.clientY, originX: widget.x, originY: widget.y, moved: false }
    window.addEventListener('pointermove', moveWidget); window.addEventListener('pointerup', stopWidgetMove, { once: true })
  }
  function moveWidget(event: PointerEvent) {
    if (!moveState) return
    const dx = (event.clientX - moveState.startX) / zoom.value; const dy = (event.clientY - moveState.startY) / zoom.value
    if (Math.abs(dx) + Math.abs(dy) > 2) moveState.moved = true
    moveState.widget.x = Math.max(0, Math.min(960 - moveState.widget.w, Math.round((moveState.originX + dx) / 8) * 8))
    moveState.widget.y = Math.max(0, Math.min(720 - moveState.widget.h, Math.round((moveState.originY + dy) / 8) * 8))
  }
  function stopWidgetMove() {
    window.removeEventListener('pointermove', moveWidget)
    if (moveState?.moved) dirty.value = true; else historyStack.value.pop()
    moveState = null
  }
  function removeSelectedWidget() {
    if (!currentProject.value || !selectedWidget.value) return
    pushHistory(); currentProject.value.layout.widgets = currentProject.value.layout.widgets.filter(widget => widget.id !== selectedWidgetId.value)
    selectedWidgetId.value = ''; dirty.value = true
  }
  function duplicateSelectedWidget() {
    if (!currentProject.value || !selectedWidget.value) return
    pushHistory(); const copy = clone(selectedWidget.value); copy.id = makeId('widget'); copy.x += 24; copy.y += 24
    currentProject.value.layout.widgets.push(copy); selectedWidgetId.value = copy.id; dirty.value = true
  }
  function updateColumns(event: Event) {
    if (!selectedWidget.value) return
    selectedWidget.value.props.columns = (event.target as HTMLInputElement).value.split(',').map(item => item.trim()).filter(Boolean); dirty.value = true
  }
  function widgetStyle(widget: LowCodeWidget) { return { left: `${widget.x}px`, top: `${widget.y}px`, width: `${widget.w}px`, height: `${widget.h}px` } }

  async function saveProject(message = '页面已保存到本地 SQLite') {
    if (!currentProject.value || saving.value) return
    saving.value = true
    try {
      currentProject.value.updatedAt = new Date().toISOString(); let saved = clone(currentProject.value)
      if (window.lowcode) saved = await window.lowcode.saveProject(saved)
      else localStorage.setItem('formix-projects', JSON.stringify(projects.value))
      const index = projects.value.findIndex(project => project.id === saved.id); if (index >= 0) projects.value[index] = saved
      dirty.value = false; notify(message)
    } catch (error) { console.error(error); notify('保存失败，请重试', 'danger') } finally { saving.value = false }
  }
  async function publishProject() {
    if (!currentProject.value) return
    currentProject.value.status = 'published'; dirty.value = true; await saveProject('应用已发布，本机可立即使用')
  }
  async function duplicateProject(project: LowCodeProject) {
    try {
      let copy: LowCodeProject
      if (window.lowcode) copy = await window.lowcode.duplicateProject(project.id)
      else {
        copy = clone(project); copy.id = makeId('project'); copy.name += ' 副本'; copy.status = 'draft'; copy.updatedAt = new Date().toISOString(); projects.value.unshift(copy)
        localStorage.setItem('formix-projects', JSON.stringify(projects.value))
      }
      if (window.lowcode) projects.value.unshift(copy)
      openBuilder(copy.id); notify('已创建应用副本')
    } catch (error) { console.error(error); notify('复制失败', 'danger') }
  }
  function openCreateProject() {
    showCreateModal.value = true
    nextTick(() => document.querySelector<HTMLInputElement>('#project-name')?.focus())
  }
  async function createProject() {
    if (!createForm.name.trim()) { notify('请先填写应用名称', 'info'); return }
    const createdAt = new Date().toISOString()
    const project: LowCodeProject = { id: makeId('project'), name: createForm.name.trim(), description: createForm.description.trim() || '一个全新的本地低代码应用', status: 'draft', category: createForm.category, layout: createTemplateLayout(createForm.template), createdAt, updatedAt: createdAt }
    projects.value.unshift(project); currentProjectId.value = project.id; showCreateModal.value = false; createForm.name = ''; createForm.description = ''; activeArea.value = 'builder'; dirty.value = true
    await nextTick(); await saveProject('新应用已创建并保存')
  }
  async function confirmDeleteProject() {
    if (!currentProject.value) return
    try {
      const id = currentProject.value.id; if (window.lowcode) await window.lowcode.deleteProject(id)
      projects.value = projects.value.filter(project => project.id !== id); if (!window.lowcode) localStorage.setItem('formix-projects', JSON.stringify(projects.value))
      currentProjectId.value = projects.value[0]?.id || ''; selectedWidgetId.value = ''; showDeleteConfirm.value = false; activeArea.value = 'workspace'; notify('应用已删除', 'info')
    } catch (error) { console.error(error); notify('删除失败', 'danger') }
  }
  function formatRelative(value: string) {
    const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
    if (minutes < 60) return `${minutes} 分钟前`; const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} 小时前`; const days = Math.floor(hours / 24)
    return days < 30 ? `${days} 天前` : new Date(value).toLocaleDateString('zh-CN')
  }
  function formatDate(value: string) { return new Date(value).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) }
  function onKeydown(event: KeyboardEvent) {
    const editing = ['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement).tagName)
    if (!editing && (event.key === 'Delete' || event.key === 'Backspace') && activeArea.value === 'builder') removeSelectedWidget()
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); saveProject() }
    if (!editing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? redo() : undo() }
  }

  watch(selectedTableId, () => { tablePage.value = 0; void loadTableRows() })

  onMounted(() => { void bootstrap(); window.addEventListener('keydown', onKeydown) })
  onBeforeUnmount(() => { window.removeEventListener('keydown', onKeydown); window.removeEventListener('pointermove', moveWidget) })

  return {
    loading, projects, activities, databasePath, activeArea, currentProjectId, selectedWidgetId, paletteSearch, paletteTab,
    inspectorTab, selectedTableId, zoom, dirty, saving, showPreview, showCreateModal, showDeleteConfirm, createForm, toast,
    canvasRef, historyStack, futureStack, currentProject, selectedWidget, selectedTable, filteredGroups, pageTitle, publishedCount,
    totalWidgets, navigate, openBuilder, undo, redo, startPaletteDrag, addWidget, onCanvasDrop, startWidgetMove,
    removeSelectedWidget, duplicateSelectedWidget, updateColumns, widgetStyle, saveProject, publishProject, duplicateProject,
    openCreateProject, createProject, confirmDeleteProject, formatRelative, formatDate, notify,
    tables, tableRows, tableColumns, tableTotal, tableLoading, tablePage, showRowEditor, editingRow, newRowData,
    loadTables, loadTableRows, insertTableRow, updateTableRow, deleteTableRow, loadWidgetData, submitFormToTable,
  }
}

