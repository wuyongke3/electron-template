<script setup lang="ts">
import AppIcon from './components/AppIcon.vue'
import WidgetRenderer from './components/WidgetRenderer.vue'
import { navItems, paletteGroups, useLowcode } from './composables/useLowcode'
import type { TableField } from './types/lowcode'

const ui = useLowcode()
const {
  loading, projects, activities, databasePath, activeArea, currentProjectId, selectedWidgetId, paletteSearch, paletteTab,
  inspectorTab, selectedTableId, zoom, dirty, saving, showPreview, showCreateModal, showDeleteConfirm, createForm, toast,
  canvasRef, historyStack, futureStack, currentProject, selectedWidget, selectedTable, filteredGroups, pageTitle, publishedCount,
  totalWidgets, navigate, openBuilder, undo, redo, startPaletteDrag, addWidget, onCanvasDrop, startWidgetMove,
  removeSelectedWidget, duplicateSelectedWidget, updateColumns, widgetStyle, saveProject, publishProject, duplicateProject,
  openCreateProject, createProject, confirmDeleteProject, formatRelative, formatDate, notify,
  tables, tableRows, tableColumns, tableTotal, tableLoading, tablePage, showRowEditor, editingRow, newRowData,
  loadTableRows, insertTableRow, updateTableRow, deleteTableRow, submitFormToTable,
} = ui

function startNewRow() {
  editingRow.value = null
  newRowData.value = Object.fromEntries(selectedTable.value.fields.filter(field => !field.isPrimaryKey).map(field => [field.name, '']))
  showRowEditor.value = true
}

function startEditRow(row: Record<string, unknown>) {
  editingRow.value = { ...row }
  newRowData.value = {}
  showRowEditor.value = true
}

function rowEditorValue(field: TableField) {
  const source = editingRow.value || newRowData.value
  return source[field.name] == null ? '' : String(source[field.name])
}

function setRowEditorValue(field: TableField, value: string) {
  const target = editingRow.value || newRowData.value
  if (field.type.toUpperCase().includes('INT') || field.type.toUpperCase().includes('REAL') || field.type.toUpperCase().includes('NUM')) {
    target[field.name] = value.trim() === '' ? null : Number(value)
  } else {
    target[field.name] = value
  }
}

function rowId(row: Record<string, unknown>) {
  return row[selectedTable.value.fields.find(field => field.isPrimaryKey)?.name || 'id']
}

function formatCell(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

async function commitRowEditor() {
  const success = editingRow.value
    ? await updateTableRow(rowId(editingRow.value), editingRow.value)
    : await insertTableRow(newRowData.value)

  if (success) {
    showRowEditor.value = false
    editingRow.value = null
    newRowData.value = {}
  }
}

async function removeRow(row: Record<string, unknown>) {
  const id = rowId(row)
  if (id === undefined || id === null || id === '') {
    notify('记录缺少主键，无法删除', 'danger')
    return
  }
  if (window.confirm('确定要删除这条记录吗？删除后无法恢复。')) await deleteTableRow(id)
}
</script>

<template>
  <div v-if="loading" class="boot-screen">
    <div class="boot-logo">F</div><strong>Formix</strong><div class="boot-loader"><span></span></div><p>正在打开本地工作台...</p>
  </div>

  <div v-else class="app-shell">
    <aside class="sidebar">
      <div class="brand" @click="navigate('workspace')">
        <div class="brand-mark"><span></span><i></i></div><div><strong>Formix</strong><small>Local Studio</small></div>
      </div>
      <button class="new-app-button" @click="openCreateProject"><AppIcon name="plus" :size="17" /><span>新建应用</span><kbd>N</kbd></button>
      <nav class="main-nav">
        <p class="nav-caption">工作空间</p>
        <button v-for="item in navItems" :key="item.id" :class="['nav-item', { active: activeArea === item.id }]" @click="navigate(item.id)">
          <AppIcon :name="item.icon" :size="18" /><span>{{ item.label }}</span><span v-if="item.id === 'activity' && activities.length" class="nav-count">{{ activities.length }}</span>
        </button>
      </nav>
      <div class="recent-projects">
        <div class="sidebar-section-title"><span>最近应用</span><button @click="navigate('workspace')"><AppIcon name="more" :size="16" /></button></div>
        <button v-for="(project, index) in projects.slice(0, 4)" :key="project.id" :class="['recent-project', { active: activeArea === 'builder' && currentProjectId === project.id }]" @click="openBuilder(project.id)">
          <span :class="['project-mini-icon', `project-color-${index % 4}`]">{{ project.name.slice(0, 1) }}</span><span class="recent-project-name">{{ project.name }}</span><span v-if="project.status === 'published'" class="live-dot"></span>
        </button>
      </div>
      <div class="sidebar-bottom">
        <div class="local-card"><span><AppIcon name="lock" :size="16" /></span><div><strong>仅本地运行</strong><small>数据不会离开此设备</small></div><i></i></div>
        <button class="profile-button"><span class="avatar">林</span><span><strong>本地管理员</strong><small>Personal workspace</small></span><AppIcon name="chevron-down" :size="15" /></button>
      </div>
    </aside>

    <main class="main-column">
      <header class="topbar">
        <div class="topbar-title">
          <button v-if="activeArea === 'builder'" class="icon-button back-button" @click="navigate('workspace')"><AppIcon name="chevron-right" :size="18" /></button>
          <div><div class="eyebrow">{{ activeArea === 'builder' ? '页面设计器' : 'Formix Workspace' }}</div><h1>{{ pageTitle }}</h1></div>
          <span v-if="activeArea === 'builder' && currentProject" :class="['status-pill', currentProject.status]"><i></i>{{ currentProject.status === 'published' ? '已发布' : '草稿' }}</span>
        </div>
        <div class="topbar-actions">
          <label class="global-search"><AppIcon name="search" :size="17" /><input placeholder="搜索应用、数据和流程" /><kbd>⌘ K</kbd></label>
          <button class="icon-button"><AppIcon name="help" :size="19" /></button><button class="icon-button notification-button"><AppIcon name="bell" :size="19" /><span></span></button>
          <button v-if="activeArea !== 'builder'" class="primary-button top-create" @click="openCreateProject"><AppIcon name="plus" :size="16" />新建应用</button>
        </div>
      </header>

      <section v-if="activeArea === 'workspace'" class="workspace-view view-scroll">
        <div class="welcome-banner">
          <div class="welcome-copy"><span class="welcome-tag"><AppIcon name="sparkle" :size="15" />本地低代码工作台</span><h2>把想法，快速变成<span>可运行的应用</span></h2><p>拖拽组件、连接 SQLite 数据，无需部署服务器。你的应用和数据始终保存在本机。</p><div><button class="primary-button" @click="openCreateProject"><AppIcon name="plus" :size="17" />创建应用</button><button class="ghost-button" @click="projects[0] && openBuilder(projects[0].id)"><AppIcon name="play" :size="16" />继续设计</button></div></div>
          <div class="welcome-visual"><div class="orb one"></div><div class="orb two"></div><div class="mini-window"><div class="mini-top"><i></i><i></i><i></i><span></span></div><div class="mini-body"><aside><b></b><b></b><b></b></aside><main><strong></strong><div><i></i><i></i><i></i></div><span></span><span></span><span></span></main></div></div><span class="visual-chip chip-db"><AppIcon name="database" :size="15" />SQLite</span><span class="visual-chip chip-flow"><AppIcon name="flow" :size="15" />自动化</span></div>
        </div>
        <div class="metric-grid">
          <article class="metric-card purple"><span><AppIcon name="apps" /></span><div><small>全部应用</small><strong>{{ projects.length }}</strong><em>本地项目</em></div><i>+{{ projects.length }}</i></article>
          <article class="metric-card green"><span><AppIcon name="play" /></span><div><small>已发布</small><strong>{{ publishedCount }}</strong><em>正常运行</em></div><i>100%</i></article>
          <article class="metric-card orange"><span><AppIcon name="layers" /></span><div><small>页面组件</small><strong>{{ totalWidgets }}</strong><em>可视化搭建</em></div><i>实时</i></article>
          <article class="metric-card blue"><span><AppIcon name="database" /></span><div><small>数据模型</small><strong>{{ tables.length }}</strong><em>SQLite 表</em></div><i>本地</i></article>
        </div>
        <div class="section-heading"><div><span class="section-kicker">YOUR APPS</span><h3>最近应用</h3><p>继续编辑，或从现有应用快速创建副本。</p></div><button class="subtle-button"><AppIcon name="apps" :size="16" />查看全部</button></div>
        <div class="project-grid">
          <article v-for="(project, index) in projects" :key="project.id" class="project-card" @click="openBuilder(project.id)">
            <div :class="['project-cover', `cover-${index % 4}`]"><div class="cover-top"><span>{{ project.category }}</span><button @click.stop><AppIcon name="more" :size="18" /></button></div><div class="cover-window"><aside><i></i><i></i><i></i></aside><main><b></b><div><i></i><i></i><i></i></div><span></span><span></span><span></span></main></div><em :class="project.status">{{ project.status === 'published' ? '● 运行中' : '○ 草稿' }}</em></div>
            <div class="project-card-body"><div><div><h4>{{ project.name }}</h4><p>{{ project.description }}</p></div><span class="round-arrow"><AppIcon name="chevron-right" :size="16" /></span></div><footer><span>更新于 {{ formatRelative(project.updatedAt) }}</span><div><button @click.stop="duplicateProject(project)"><AppIcon name="copy" :size="15" /></button><button @click.stop="openBuilder(project.id)"><AppIcon name="eye" :size="15" /></button></div></footer></div>
          </article>
          <button class="new-project-card" @click="openCreateProject"><span><AppIcon name="plus" :size="24" /></span><strong>创建新应用</strong><small>从模板或空白画布开始</small></button>
        </div>
      </section>

      <template v-else-if="activeArea === 'builder' && currentProject">
        <div class="builder-toolbar">
          <div class="builder-breadcrumb"><span>{{ currentProject.layout.pageName }}</span><AppIcon name="chevron-right" :size="14" /><strong>画布</strong></div>
          <div class="builder-center-tools"><button :disabled="!historyStack.length" @click="undo"><AppIcon name="undo" :size="17" /></button><button :disabled="!futureStack.length" @click="redo"><AppIcon name="redo" :size="17" /></button><i></i><select v-model.number="zoom"><option :value="0.6">60%</option><option :value="0.7">70%</option><option :value="0.78">78%</option><option :value="0.9">90%</option><option :value="1">100%</option></select></div>
          <div class="builder-actions"><span :class="['save-state', { dirty }]"><i></i>{{ saving ? '正在保存...' : dirty ? '有未保存更改' : '已保存到本地' }}</span><button class="ghost-button compact" @click="showPreview = true"><AppIcon name="eye" :size="16" />预览</button><button class="ghost-button compact" @click="saveProject()"><AppIcon name="save" :size="16" />保存</button><button class="primary-button compact" @click="publishProject"><AppIcon name="play" :size="15" />发布</button></div>
        </div>
        <section class="builder-layout">
          <aside class="component-panel">
            <div class="panel-tabs"><button :class="{ active: paletteTab === 'components' }" @click="paletteTab = 'components'">组件</button><button :class="{ active: paletteTab === 'pages' }" @click="paletteTab = 'pages'">页面</button></div>
            <template v-if="paletteTab === 'components'">
              <label class="panel-search"><AppIcon name="search" :size="15" /><input v-model="paletteSearch" placeholder="搜索组件" /></label>
              <div class="component-scroll"><div v-for="group in filteredGroups" :key="group.name" class="component-group"><p>{{ group.name }}</p><div class="component-grid"><button v-for="item in group.items" :key="item.type" draggable="true" @dragstart="startPaletteDrag($event, item.type)" @click="addWidget(item.type)"><span><AppIcon :name="item.icon" :size="18" /></span><div><strong>{{ item.name }}</strong><small>{{ item.description }}</small></div><AppIcon name="plus" :size="14" /></button></div></div></div>
              <div class="panel-tip"><AppIcon name="cursor" :size="15" /><span>拖拽组件到画布，或单击快速添加</span></div>
            </template>
            <div v-else class="pages-panel"><div><span>应用页面</span><button @click="notify('页面创建功能已预留', 'info')"><AppIcon name="plus" :size="15" /></button></div><button class="page-item active"><span><AppIcon name="apps" :size="15" /></span><div><strong>{{ currentProject.layout.pageName }}</strong><small>/index</small></div><AppIcon name="more" :size="15" /></button><button class="page-item"><span><AppIcon name="settings" :size="15" /></span><div><strong>应用设置</strong><small>/settings</small></div><em>预留</em></button></div>
          </aside>

          <div class="canvas-workspace" @click="selectedWidgetId = ''">
            <div class="canvas-rulers"><span>0</span><span>240</span><span>480</span><span>720</span><span>960</span></div>
            <div class="canvas-stage"><div class="canvas-frame" :style="{ width: `${960 * zoom}px`, height: `${720 * zoom}px` }">
              <div ref="canvasRef" class="design-canvas" :style="{ transform: `scale(${zoom})`, background: currentProject.layout.canvas.background }" @dragover.prevent @drop.stop.prevent="onCanvasDrop" @click.stop="selectedWidgetId = ''">
                <div class="canvas-grid-pattern"></div>
                <div v-for="widget in currentProject.layout.widgets" :key="widget.id" :class="['canvas-widget', `widget-${widget.type}`, { selected: selectedWidgetId === widget.id }]" :style="widgetStyle(widget)" @pointerdown="startWidgetMove($event, widget)" @click.stop="selectedWidgetId = widget.id">
                  <span v-if="selectedWidgetId === widget.id" class="widget-label">{{ widget.name }}</span><i v-if="selectedWidgetId === widget.id" class="handle nw"></i><i v-if="selectedWidgetId === widget.id" class="handle ne"></i><i v-if="selectedWidgetId === widget.id" class="handle sw"></i><i v-if="selectedWidgetId === widget.id" class="handle se"></i>
                  <WidgetRenderer :widget="widget" :on-submit="submitFormToTable" />
                </div>
                <div v-if="!currentProject.layout.widgets.length" class="empty-canvas"><span><AppIcon name="layers" :size="26" /></span><strong>从左侧拖入第一个组件</strong><p>也可以单击组件，将它快速添加到画布</p></div>
              </div>
            </div></div>
            <div class="canvas-footer"><span><AppIcon name="monitor" :size="14" />960 × 720</span><span>缩放 {{ Math.round(zoom * 100) }}%</span><span><i></i>8px 网格已开启</span></div>
          </div>

          <aside class="inspector-panel">
            <template v-if="selectedWidget">
              <div class="inspector-head"><div><span><AppIcon :name="paletteGroups.flatMap(g => g.items).find(i => i.type === selectedWidget?.type)?.icon || 'apps'" :size="17" /></span><div><small>当前选中</small><strong>{{ selectedWidget.name }}</strong></div></div><button @click="selectedWidgetId = ''"><AppIcon name="close" :size="16" /></button></div>
              <div class="panel-tabs inspector-tabs"><button :class="{ active: inspectorTab === 'properties' }" @click="inspectorTab = 'properties'">属性</button><button :class="{ active: inspectorTab === 'events' }" @click="inspectorTab = 'events'">交互</button></div>
              <div v-if="inspectorTab === 'properties'" class="inspector-scroll">
                <section class="property-section"><div class="property-title"><span>内容</span><AppIcon name="chevron-down" :size="14" /></div>
                  <label class="property-field"><span>组件名称</span><input v-model="selectedWidget.name" @input="dirty = true" /></label>
                  <label v-if="selectedWidget.type !== 'divider'" class="property-field"><span>{{ selectedWidget.type === 'stat' ? '指标名称' : '显示文字' }}</span><input v-model="selectedWidget.props.text" @input="dirty = true" /></label>
                  <label v-if="selectedWidget.type === 'heading' || selectedWidget.type === 'image'" class="property-field"><span>说明文字</span><textarea v-model="selectedWidget.props.description" rows="2" @input="dirty = true"></textarea></label>
                  <label v-if="selectedWidget.type === 'input'" class="property-field"><span>占位提示</span><input v-model="selectedWidget.props.placeholder" @input="dirty = true" /></label>
                  <label v-if="selectedWidget.type === 'select'" class="property-field"><span>选项（逗号分隔）</span><textarea v-model="selectedWidget.props.options" rows="2" @input="dirty = true"></textarea></label>
                  <label v-if="selectedWidget.type === 'table'" class="property-field"><span>列（逗号分隔）</span><textarea :value="selectedWidget.props.columns?.join(', ')" rows="3" @input="updateColumns"></textarea></label>
                  <div v-if="selectedWidget.type === 'stat'" class="property-row"><label class="property-field"><span>数值</span><input v-model="selectedWidget.props.value" @input="dirty = true" /></label><label class="property-field"><span>趋势</span><input v-model="selectedWidget.props.trend" @input="dirty = true" /></label></div>
                  <label v-if="selectedWidget.type === 'input' || selectedWidget.type === 'select'" class="property-check"><input v-model="selectedWidget.props.required" type="checkbox" @change="dirty = true" /><span><i><AppIcon name="check" :size="12" /></i>设为必填项</span></label>
                </section>
                <section class="property-section"><div class="property-title"><span>样式</span><AppIcon name="chevron-down" :size="14" /></div>
                  <label v-if="!['input', 'select'].includes(selectedWidget.type)" class="property-field"><span>强调色</span><div class="color-control"><input v-model="selectedWidget.props.accent" type="color" @input="dirty = true" /><input v-model="selectedWidget.props.accent" @input="dirty = true" /></div></label>
                  <label v-if="selectedWidget.type === 'heading' || selectedWidget.type === 'text'" class="property-field"><span>对齐方式</span><div class="segmented-control"><button :class="{ active: selectedWidget.props.align === 'left' }" @click="selectedWidget.props.align = 'left'; dirty = true">左</button><button :class="{ active: selectedWidget.props.align === 'center' }" @click="selectedWidget.props.align = 'center'; dirty = true">中</button><button :class="{ active: selectedWidget.props.align === 'right' }" @click="selectedWidget.props.align = 'right'; dirty = true">右</button></div></label>
                  <label v-if="selectedWidget.type === 'button'" class="property-field"><span>按钮样式</span><select v-model="selectedWidget.props.variant" @change="dirty = true"><option value="primary">主要按钮</option><option value="secondary">次要按钮</option><option value="outline">描边按钮</option></select></label>
                  <label v-if="selectedWidget.type === 'heading' || selectedWidget.type === 'text'" class="property-field"><span>字号</span><div class="unit-input"><input v-model.number="selectedWidget.props.fontSize" type="number" @input="dirty = true" /><em>px</em></div></label>
                  <label v-if="['button', 'input', 'select', 'table', 'stat', 'image'].includes(selectedWidget.type)" class="property-field"><span>圆角</span><div class="unit-input"><input v-model.number="selectedWidget.props.radius" type="number" @input="dirty = true" /><em>px</em></div></label>
                </section>                <section class="property-section"><div class="property-title"><span>布局</span><AppIcon name="chevron-down" :size="14" /></div><div class="position-grid"><label><span>X</span><input v-model.number="selectedWidget.x" type="number" @input="dirty = true" /></label><label><span>Y</span><input v-model.number="selectedWidget.y" type="number" @input="dirty = true" /></label><label><span>W</span><input v-model.number="selectedWidget.w" type="number" @input="dirty = true" /></label><label><span>H</span><input v-model.number="selectedWidget.h" type="number" @input="dirty = true" /></label></div></section>
                <section class="property-section"><div class="property-title"><span>数据绑定</span><AppIcon name="chevron-down" :size="14" /></div>
                  <label class="property-field"><span>绑定数据表</span><select :value="selectedWidget.props.dataSource?.table || ''" @change="selectedWidget.props.dataSource = { table: ($event.target as HTMLSelectElement).value, mode: 'list' }; dirty = true"><option value="">不绑定</option><option v-for="table in tables" :key="table.name" :value="table.name">{{ table.title }}（{{ table.name }}）</option></select></label>
                  <template v-if="selectedWidget.props.dataSource?.table">
                    <label class="property-field"><span>查询模式</span><select v-model="selectedWidget.props.dataSource.mode" @change="dirty = true"><option value="list">多行列表</option><option value="single">单行数据</option><option value="count">记录计数</option><option value="aggregate">聚合计数</option></select></label>
                    <label class="property-field"><span>排序字段</span><input v-model="selectedWidget.props.dataSource.orderBy" placeholder="如 id DESC" @input="dirty = true" /></label>
                    <label class="property-field"><span>过滤条件</span><input v-model="selectedWidget.props.dataSource.where" placeholder="如 status = '跟进中'" @input="dirty = true" /></label>
                    <label v-if="selectedWidget.props.dataSource.mode === 'list'" class="property-field"><span>返回行数</span><input v-model.number="selectedWidget.props.dataSource.limit" type="number" min="1" max="200" @input="dirty = true" /></label>
                  </template>
                </section>
                <section v-if="selectedWidget.type === 'button'" class="property-section"><div class="property-title"><span>表单提交</span><AppIcon name="chevron-down" :size="14" /></div>
                  <label class="property-field"><span>提交到数据表</span><select :value="selectedWidget.props.submitTo?.table || ''" @change="selectedWidget.props.submitTo = { table: ($event.target as HTMLSelectElement).value }; dirty = true"><option value="">不提交</option><option v-for="table in tables" :key="table.name" :value="table.name">{{ table.title }}（{{ table.name }}）</option></select></label>
                </section>
              </div>
              <div v-else class="events-panel"><span><AppIcon name="flow" :size="24" /></span><h4>配置组件交互</h4><p>为组件添加点击、提交或值变化事件。</p><button @click="notify('事件配置功能已预留', 'info')"><AppIcon name="plus" :size="15" />添加事件</button></div>
              <div class="inspector-actions"><button @click="duplicateSelectedWidget"><AppIcon name="copy" :size="15" />复制</button><button class="danger" @click="removeSelectedWidget"><AppIcon name="trash" :size="15" />删除</button></div>
            </template>
            <template v-else>
              <div class="inspector-empty-head"><span>页面属性</span><AppIcon name="settings" :size="17" /></div><div class="inspector-scroll page-properties"><div class="page-preview-card"><div><span></span><span></span><span></span></div><strong>{{ currentProject.layout.pageName }}</strong><small>960 × 720 桌面画布</small></div><section class="property-section"><div class="property-title"><span>页面设置</span><AppIcon name="chevron-down" :size="14" /></div><label class="property-field"><span>页面名称</span><input v-model="currentProject.layout.pageName" @input="dirty = true" /></label><label class="property-field"><span>画布背景</span><div class="color-control"><input v-model="currentProject.layout.canvas.background" type="color" @input="dirty = true" /><input v-model="currentProject.layout.canvas.background" @input="dirty = true" /></div></label></section><div class="empty-inspector-tip"><AppIcon name="cursor" :size="18" /><p>在画布中选择一个组件，即可编辑它的内容、样式和交互。</p></div></div><div class="page-danger-zone"><button @click="showDeleteConfirm = true"><AppIcon name="trash" :size="15" />删除应用</button></div>
            </template>
          </aside>
        </section>
      </template>

      <section v-else-if="activeArea === 'data'" class="module-view view-scroll">
        <div class="module-hero"><div><span class="section-kicker">LOCAL DATABASE</span><h2>可视化管理 SQLite 数据</h2><p>定义字段、查看记录并关联页面组件，所有数据仅保存在本机。</p></div><button class="primary-button" @click="notify('数据表创建向导已预留', 'info')"><AppIcon name="plus" :size="16" />新建数据表</button></div>
        <div class="database-banner"><span><AppIcon name="database" :size="24" /></span><div><strong>SQLite 本地数据库</strong><p>{{ databasePath }}</p></div><em><i></i>已连接</em><button @click="notify('数据库路径已复制')"><AppIcon name="copy" :size="16" /></button></div>
        <div class="data-layout">
          <aside class="model-list"><header><strong>数据表</strong><span>{{ tables.length }}</span><button @click="notify('数据表创建向导已预留', 'info')"><AppIcon name="plus" :size="15" /></button></header><label><AppIcon name="search" :size="15" /><input placeholder="搜索数据表" /></label><button v-for="table in tables" :key="table.name" :class="{ active: selectedTableId === table.name }" @click="selectedTableId = table.name"><span :style="{ background: table.color + '18', color: table.color }"><AppIcon name="table" :size="17" /></span><div><strong>{{ table.title }}</strong><small>{{ table.name }}</small></div><em>{{ table.rowCount.toLocaleString() }}</em></button><footer><AppIcon name="lock" :size="14" />本机 SQLite · 自动保存</footer></aside>
          <article v-if="selectedTable" class="schema-card"><header><div><span :style="{ background: selectedTable.color + '18', color: selectedTable.color }"><AppIcon name="table" :size="20" /></span><div><small>数据表</small><h3>{{ selectedTable.title }} <code>{{ selectedTable.name }}</code></h3></div></div><button class="subtle-button" @click="loadTableRows()"><AppIcon name="save" :size="15" />刷新数据</button></header><div class="schema-stats"><div><small>记录数量</small><strong>{{ selectedTable.rowCount.toLocaleString() }}</strong></div><div><small>字段数量</small><strong>{{ selectedTable.fields.length }}</strong></div><div><small>存储引擎</small><strong>SQLite 3</strong></div><div><small>当前页</small><strong>{{ tableLoading ? '加载中…' : tablePage + 1 }}</strong></div></div>
            <div class="schema-table"><div class="schema-row head" :style="{ gridTemplateColumns: 'repeat(' + Math.max(tableColumns.length, 1) + ', minmax(100px, 1fr)) 104px' }"><span v-for="column in tableColumns" :key="column">{{ column }}</span><span>操作</span></div><div v-if="tableLoading" class="schema-row" :style="{ gridTemplateColumns: '1fr' }"><span>正在加载数据…</span></div><div v-else-if="!tableRows.length" class="schema-row" :style="{ gridTemplateColumns: '1fr' }"><span>暂无记录，点击“新增记录”开始添加。</span></div><div v-for="row in tableRows" :key="String(rowId(row))" class="schema-row" :style="{ gridTemplateColumns: 'repeat(' + Math.max(tableColumns.length, 1) + ', minmax(100px, 1fr)) 104px' }"><span v-for="column in tableColumns" :key="column" :title="formatCell(row[column])">{{ formatCell(row[column]) }}</span><span><button class="icon-button" title="编辑" @click="startEditRow(row)"><AppIcon name="save" :size="14" /></button><button class="icon-button" title="删除" @click="removeRow(row)"><AppIcon name="trash" :size="14" /></button></span></div></div>
            <div class="add-field-row" style="justify-content: space-between; width: auto; margin-right: 15px"><button class="primary-button compact" @click="startNewRow"><AppIcon name="plus" :size="15" />新增记录</button><div style="display:flex;align-items:center;gap:8px;color:#969aaa;font-size:8px"><span>共 {{ tableTotal.toLocaleString() }} 条</span><button class="icon-button" :disabled="tablePage === 0" @click="tablePage--; loadTableRows()"><AppIcon name="chevron-right" :size="14" style="transform:rotate(180deg)" /></button><span>{{ tablePage + 1 }}</span><button class="icon-button" :disabled="(tablePage + 1) * 20 >= tableTotal" @click="tablePage++; loadTableRows()"><AppIcon name="chevron-right" :size="14" /></button></div></div>
            <div class="schema-table"><div class="schema-row head"><span>字段名称</span><span>数据类型</span><span>说明</span><span>约束</span></div><div v-for="field in selectedTable.fields" :key="field.name" class="schema-row"><span><i :class="{ primary: field.isPrimaryKey }">{{ field.isPrimaryKey ? 'PK' : '#' }}</i><strong>{{ field.name }}</strong></span><span><code>{{ field.type }}</code></span><span>{{ field.description }}</span><span><em>{{ field.isPrimaryKey ? 'PRIMARY KEY' : field.isNotNull ? 'NOT NULL' : '—' }}</em></span></div></div><button class="add-field-row" @click="notify('字段编辑器已预留', 'info')"><AppIcon name="plus" :size="15" />添加字段</button>
          </article>
          <article v-else class="schema-card" style="padding:30px;text-align:center">暂无可用数据表</article>
        </div>
      </section>

      <section v-else-if="activeArea === 'flows'" class="flow-view">
        <div class="flow-toolbar"><div><span class="section-kicker">AUTOMATION</span><h2>客户创建后自动通知</h2></div><div><span><i></i>流程已启用</span><button class="ghost-button compact"><AppIcon name="play" :size="15" />测试运行</button><button class="primary-button compact" @click="notify('流程已保存')"><AppIcon name="save" :size="15" />保存流程</button></div></div>
        <div class="flow-canvas"><div class="flow-grid"></div><div class="flow-tools"><button class="active"><AppIcon name="cursor" :size="17" /></button><button><AppIcon name="plus" :size="17" /></button><i></i><button>＋</button><button>−</button></div><div class="connector c1"></div><div class="connector c2"></div>
          <article class="flow-node trigger"><header><span class="purple"><AppIcon name="database" :size="18" /></span><div><small>触发器</small><strong>新增客户记录</strong></div><button><AppIcon name="more" :size="15" /></button></header><div><span>数据表</span><strong>customers</strong></div><i></i></article>
          <button class="flow-add a1"><AppIcon name="plus" :size="15" /></button>
          <article class="flow-node condition"><header><span class="orange"><AppIcon name="flow" :size="18" /></span><div><small>条件判断</small><strong>客户等级判断</strong></div><button><AppIcon name="more" :size="15" /></button></header><div class="condition-code"><span>如果</span><code>customer.level</code><b>等于</b><em>重要客户</em></div><label>是</label><i></i></article>
          <button class="flow-add a2"><AppIcon name="plus" :size="15" /></button>
          <article class="flow-node action"><header><span class="green"><AppIcon name="bell" :size="18" /></span><div><small>执行动作</small><strong>发送桌面通知</strong></div><button><AppIcon name="more" :size="15" /></button></header><div><span>通知内容</span><strong>有一位新的重要客户</strong></div></article>
          <div class="flow-hint"><AppIcon name="sparkle" :size="16" />流程仅在本机运行，不依赖云端服务</div>
        </div>
      </section>

      <section v-else class="module-view view-scroll activity-view">
        <div class="module-hero"><div><span class="section-kicker">ACTIVITY</span><h2>本地运行日志</h2><p>查看应用设计、发布和自动化流程的最近活动。</p></div><button class="subtle-button" @click="notify('日志已刷新')"><AppIcon name="activity" :size="16" />刷新日志</button></div>
        <div class="activity-summary"><article><span class="green"><AppIcon name="check" /></span><div><small>今日成功运行</small><strong>24</strong></div></article><article><span class="purple"><AppIcon name="save" /></span><div><small>设计保存</small><strong>{{ activities.length }}</strong></div></article><article><span class="orange"><AppIcon name="flow" /></span><div><small>自动化触发</small><strong>8</strong></div></article><article><span class="blue"><AppIcon name="database" /></span><div><small>数据写入</small><strong>126</strong></div></article></div>
        <div class="activity-card"><header><div><strong>最近活动</strong><span>仅显示本机记录</span></div><label><AppIcon name="search" :size="15" /><input placeholder="搜索日志" /></label></header><div class="activity-row head"><span>事件</span><span>应用</span><span>状态</span><span>时间</span></div><div v-for="(item, index) in (activities.length ? activities : [{ id: 1, projectId: 'demo', projectName: '客户管理系统', action: '保存了页面设计', createdAt: new Date().toISOString() }])" :key="item.id" class="activity-row"><span><i :class="`tone-${index % 4}`"><AppIcon :name="index % 2 ? 'play' : 'save'" :size="16" /></i><strong>{{ item.action }}</strong></span><span>{{ item.projectName }}</span><span><em><i></i>成功</em></span><span>{{ formatDate(item.createdAt) }}</span></div></div>
      </section>
    </main>

    <Transition name="fade"><div v-if="showPreview && currentProject" class="modal-backdrop preview-backdrop" @click.self="showPreview = false"><div class="preview-modal"><header><div><span><i></i>实时预览</span><strong>{{ currentProject.name }} · {{ currentProject.layout.pageName }}</strong></div><button @click="showPreview = false"><AppIcon name="close" :size="18" /></button></header><div class="preview-body"><div class="preview-browser"><div class="browser-bar"><i></i><i></i><i></i><span><AppIcon name="lock" :size="12" />formix.local/{{ currentProject.layout.pageName }}</span></div><div class="preview-scroll"><div class="design-canvas preview-canvas" :style="{ background: currentProject.layout.canvas.background }"><div v-for="widget in currentProject.layout.widgets" :key="widget.id" :class="['canvas-widget', `widget-${widget.type}`]" :style="widgetStyle(widget)"><WidgetRenderer :widget="widget" :on-submit="submitFormToTable" /></div></div></div></div></div></div></div></Transition>


    <Transition name="fade"><div v-if="showRowEditor && selectedTable" class="modal-backdrop" @click.self="showRowEditor = false"><div class="dialog" style="width:min(570px, calc(100vw - 40px))"><header class="create-dialog" style="display:flex;align-items:center;justify-content:space-between;padding:18px 20px;border-bottom:1px solid #ececf1"><div><strong>{{ editingRow ? '编辑记录' : '新增记录' }}</strong><p style="margin:3px 0 0;color:#969aaa;font-size:8px">{{ selectedTable.title }} · {{ selectedTable.name }}</p></div><button @click="showRowEditor = false"><AppIcon name="close" :size="18" /></button></header><div class="dialog-body"><label v-for="field in selectedTable.fields" v-show="!field.isPrimaryKey || editingRow" :key="field.name"><span>{{ field.description || field.name }} <code style="margin-left:4px;color:#969aaa">{{ field.name }}</code></span><input :value="rowEditorValue(field)" :type="field.type.toUpperCase().includes('INT') || field.type.toUpperCase().includes('REAL') || field.type.toUpperCase().includes('NUM') ? 'number' : 'text'" :disabled="field.isPrimaryKey" @input="setRowEditorValue(field, ($event.target as HTMLInputElement).value)" /></label></div><footer style="display:flex;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid #ececf1;background:#fafafd"><button class="ghost-button" @click="showRowEditor = false">取消</button><button class="primary-button" @click="commitRowEditor">保存记录</button></footer></div></div></Transition>
    <Transition name="fade"><div v-if="showCreateModal" class="modal-backdrop" @click.self="showCreateModal = false"><div class="dialog create-dialog"><header><div><span><AppIcon name="sparkle" :size="20" /></span><div><h3>创建新应用</h3><p>选择一个起点，几分钟内完成你的应用。</p></div></div><button @click="showCreateModal = false"><AppIcon name="close" :size="18" /></button></header><div class="dialog-body"><label><span>应用名称 <i>*</i></span><input id="project-name" v-model="createForm.name" placeholder="例如：供应商管理系统" @keydown.enter="createProject" /></label><label><span>应用描述</span><textarea v-model="createForm.description" rows="2" placeholder="简单描述这个应用解决的问题"></textarea></label><label><span>业务分类</span><select v-model="createForm.category"><option>业务应用</option><option>客户运营</option><option>订单管理</option><option>服务支持</option><option>内部工具</option></select></label><div class="template-picker"><span>选择模板</span><div><button :class="{ active: createForm.template === 'dashboard' }" @click="createForm.template = 'dashboard'"><i class="template-preview dashboard"><b></b><span></span><span></span><span></span><em></em></i><strong>数据看板</strong><small>指标与数据表格</small></button><button :class="{ active: createForm.template === 'form' }" @click="createForm.template = 'form'"><i class="template-preview form"><b></b><span></span><span></span><em></em></i><strong>信息表单</strong><small>收集和提交数据</small></button><button :class="{ active: createForm.template === 'blank' }" @click="createForm.template = 'blank'"><i class="template-preview blank"><AppIcon name="plus" :size="20" /></i><strong>空白画布</strong><small>完全自由搭建</small></button></div></div></div><footer><span><AppIcon name="lock" :size="14" />创建后自动保存到本地 SQLite</span><div><button class="ghost-button" @click="showCreateModal = false">取消</button><button class="primary-button" @click="createProject">创建并开始设计<AppIcon name="chevron-right" :size="15" /></button></div></footer></div></div></Transition>

    <Transition name="fade"><div v-if="showDeleteConfirm && currentProject" class="modal-backdrop" @click.self="showDeleteConfirm = false"><div class="confirm-dialog"><span><AppIcon name="trash" :size="22" /></span><h3>删除“{{ currentProject.name }}”？</h3><p>应用设计将从本地 SQLite 中永久删除，此操作无法撤销。</p><div><button class="ghost-button" @click="showDeleteConfirm = false">取消</button><button class="danger-button" @click="confirmDeleteProject">确认删除</button></div></div></div></Transition>
    <Transition name="toast"><div v-if="toast.show" :class="['toast-message', toast.tone]"><span><AppIcon :name="toast.tone === 'danger' ? 'close' : toast.tone === 'info' ? 'sparkle' : 'check'" :size="15" /></span>{{ toast.message }}</div></Transition>
  </div>
</template>
