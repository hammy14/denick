import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'
import { siteUrl } from '../utils/siteApi'
import { formatRelative } from '../utils/formatDate'
import { HealthScoreWidget, VelocityChartWidget, TaskDistributionWidget, BurndownChartWidget } from '../components/AnalyticsWidgets'
import QuickTaskModal from '../components/QuickTaskModal'
import { SiteSwitcherIcon } from '../components/SiteIcon'
import KanbanView from '../components/KanbanView'
import { TaskAssignmentView, OverdueTaskAlerts } from '../components/TaskManagementWidgets'
import AdvancedFilters from '../components/AdvancedFilters'
import FilterPresets from '../components/FilterPresets'
import FullTextSearch from '../components/FullTextSearch'
import FilterSuggestions from '../components/FilterSuggestions'
import TaskTemplateCreator from '../components/TaskTemplateCreator'
import TemplateLibrary from '../components/TemplateLibrary'
import BulkTaskOperations from '../components/BulkTaskOperations'
import BatchStatusUpdater from '../components/BatchStatusUpdater'
import TaskDependencyLinker from '../components/TaskDependencyLinker'
import DependencyVisualization from '../components/DependencyVisualization'
import BlockingTaskAlerts from '../components/BlockingTaskAlerts'
import CriticalPathAnalysis from '../components/CriticalPathAnalysis'
import TaskAutomationRules from '../components/TaskAutomationRules'
import TaskScheduling from '../components/TaskScheduling'
import RecurringTasks from '../components/RecurringTasks'
import TaskNotifications from '../components/TaskNotifications'
import DashboardCustomization from '../components/DashboardCustomization'
import RealtimeCollaboration from '../components/RealtimeCollaboration'
import AdvancedSearchFilters from '../components/AdvancedSearchFilters'
import MobileAppSupport from '../components/MobileAppSupport'
import DashboardTests from '../components/DashboardTests'
import DashboardDocumentation from '../components/DashboardDocumentation'
import DashboardVideoGuide from '../components/DashboardVideoGuide'
import ExportReports from '../components/ExportReports'
import CustomReportBuilder from '../components/CustomReportBuilder'
import TeamPerformanceAnalytics from '../components/TeamPerformanceAnalytics'
import ProjectForecasting from '../components/ProjectForecasting'
import TaskTimeTracking from '../components/TaskTimeTracking'
import LANQRCodeManager from '../components/LANQRCodeManager'

const API = `${API_BASE}/api`

// Helper function to get priority color
const getPriorityColor = (priority) => {
  const colors = {
    'Low': '#6b7280',
    'Medium': '#3b82f6',
    'High': '#f97316',
    'Critical': '#ef4444'
  }
  return colors[priority] || '#6b7280'
}

// Helper function to get progress bar color
const getProgressColor = (pct) => {
  if (pct < 25) return '#ef4444'
  if (pct < 75) return '#f97316'
  return '#10b981'
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [activeView, setActiveView] = useState('overview') // overview, kanban, tasks, alerts
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  // PHASE 4: Advanced Filtering & Search
  const [advancedFilters, setAdvancedFilters] = useState({
    status: [],
    priority: [],
    type: [],
    shirtSize: [],
    assignee: [],
    dateRange: 'all'
  })
  const [searchResults, setSearchResults] = useState([])
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false)
  // PHASE 5: Task Templates & Bulk Operations
  const [showTemplateCreator, setShowTemplateCreator] = useState(false)
  const [showTemplateLibrary, setShowTemplateLibrary] = useState(false)
  const [showBulkOperations, setShowBulkOperations] = useState(false)
  const [showBatchStatusUpdater, setShowBatchStatusUpdater] = useState(false)
  // PHASE 6: Task Dependencies & Relationships
  const [showDependencyLinker, setShowDependencyLinker] = useState(false)
  const [showDependencyVisualization, setShowDependencyVisualization] = useState(false)
  const [selectedTaskForDependency, setSelectedTaskForDependency] = useState(null)
  // PHASE 7: Task Automation & Workflows
  const [showAutomationRules, setShowAutomationRules] = useState(false)
  const [showTaskScheduling, setShowTaskScheduling] = useState(false)
  const [showRecurringTasks, setShowRecurringTasks] = useState(false)
  const [showTaskNotifications, setShowTaskNotifications] = useState(false)
  // TASKS 725-728: Extended Features
  const [showDashboardCustomization, setShowDashboardCustomization] = useState(false)
  const [showRealtimeCollaboration, setShowRealtimeCollaboration] = useState(false)
  const [showAdvancedSearchFilters, setShowAdvancedSearchFilters] = useState(false)
  const [showMobileAppSupport, setShowMobileAppSupport] = useState(false)
  // TASKS 721-724, 730: Testing, Documentation, Video Guide, Export Reports
  const [showDashboardTests, setShowDashboardTests] = useState(false)
  const [showDashboardDocumentation, setShowDashboardDocumentation] = useState(false)
  const [showDashboardVideoGuide, setShowDashboardVideoGuide] = useState(false)
  const [showExportReports, setShowExportReports] = useState(false)
  // TASKS 729, 731, 732: Custom Reports, Team Analytics, Forecasting
  const [showCustomReportBuilder, setShowCustomReportBuilder] = useState(false)
  const [showTeamPerformanceAnalytics, setShowTeamPerformanceAnalytics] = useState(false)
  const [showProjectForecasting, setShowProjectForecasting] = useState(false)
  // TASKS 642, 662, 663, 664: Time Tracking, LAN QR Code
  const [showTaskTimeTracking, setShowTaskTimeTracking] = useState(false)
  const [showLANQRCodeManager, setShowLANQRCodeManager] = useState(false)
  const { activeSite, sites } = useSite()
  const navigate = useNavigate()

  // PHASE 3 TASK 1: Keyboard shortcut for quick task creation (Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsModalOpen(true)
        // Default to first active project if available
        if (data?.topProjects?.length > 0) {
          const activeProj = data.topProjects.find(p => p.status === 'Active')
          setSelectedProjectId(activeProj?.id || data.topProjects[0].id)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [data])

  useEffect(() => {
    async function load() {
      try {
        const sid = activeSite?.id
        if (!sid) {
          console.log('No active site, skipping data load')
          setLoading(false)
          return
        }
        
        console.log('Loading dashboard data for site:', sid)
        const [projects, social, health, activity, allSiteProjects] = await Promise.all([
          authFetch(siteUrl('/pt/projects', sid)).then(r => r.ok ? r.json() : []).catch(() => []),
          authFetch(siteUrl('/social/analytics', sid)).then(r => r.ok ? r.json() : null).catch(() => null),
          fetch(`${API}/health`).then(r => r.ok ? r.json() : null).catch(() => null),
          authFetch(`${API}/activity?limit=10${sid ? '&site_id=' + sid : ''}`).then(r => r.ok ? r.json() : []).catch(() => []),
          authFetch(`${API}/pt/projects`).then(r => r.ok ? r.json() : []).catch(() => []),
        ])

        const allProjects = Array.isArray(projects) ? projects : []
        const activeProjects = allProjects.filter(p => p.status === 'Active')
        const totalTasks = allProjects.reduce((s, p) => s + Number(p.task_count || 0), 0)
        const doneTasks = allProjects.reduce((s, p) => s + Number(p.done_count || 0), 0)

        console.log('Dashboard data loaded:', { projects: allProjects.length, activeProjects: activeProjects.length })

        setData({
          projects: allProjects.length,
          activeProjects: activeProjects.length,
          totalTasks,
          doneTasks,
          openTasks: totalTasks - doneTasks,
          socialPosts: social?.posts?.total || 0,
          socialPublished: social?.posts?.published || 0,
          socialAccounts: Array.isArray(social?.accounts) ? social.accounts.filter(a => a.is_active)?.length : 0,
          dbHealth: health?.ok ? 'Healthy' : 'Unknown',
          dbActive: health?.totalActive || 0,
          dbLimit: health?.totalLimit || 0,
          recentActivity: Array.isArray(activity) ? activity.slice(0, 8) : [],
          topProjects: allProjects,
          allSiteProjects: Array.isArray(allSiteProjects) ? allSiteProjects.filter(p => p.status === 'Active' || p.status === 'In Progress') : [],
        })
      } catch (err) {
        console.error('Error loading dashboard data:', err)
      }
      setLoading(false)
    }
    load()
  }, [activeSite?.id])

  if (loading) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Loading dashboard...</div>
  if (!data) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Could not load dashboard data.</div>

  // PHASE 1 TASK 1: Filter projects by status
  const statusOptions = ['All', 'Active', 'On Hold', 'Completed', 'Cancelled']
  const filteredByStatus = statusFilter === 'All' 
    ? data.topProjects 
    : data.topProjects.filter(p => p.status === statusFilter)

  // PHASE 1 TASK 2: Search projects by name or ID
  const filteredProjects = filteredByStatus.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toString().includes(searchTerm)
  )

  // Get first active project for modal default
  const defaultProjectId = selectedProjectId || data.topProjects.find(p => p.status === 'Active')?.id || data.topProjects[0]?.id

  return (
    <div>
      <div style={{ marginBottom: 'var(--sp-6)' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {activeSite && <SiteSwitcherIcon site={activeSite} size={26} />}
          <span>{activeSite?.name || 'Dashboard'}</span>
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {activeSite?.domain || 'Overview of all managed systems'}
          {sites.length > 1 && <span style={{ marginLeft: '0.5rem' }}>· {sites.length} sites managed</span>}
        </p>
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: 'var(--sp-4)', flexWrap: 'wrap' }}>
        <button onClick={() => navigate('/projects')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📁 New Project
        </button>
        <button onClick={() => setIsModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: 'var(--green)', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          ✅ New Task (⌘K)
        </button>
        <button onClick={() => navigate('/social/posts')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: 'var(--purple)', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          ✍️ New Post
        </button>
        <button onClick={() => navigate('/content/announcements')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: 'var(--orange)', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📢 New Announcement
        </button>
        {/* PHASE 5: Task Templates & Bulk Operations */}
        <button onClick={() => setShowTemplateCreator(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#8b5cf6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📋 Create Template
        </button>
        <button onClick={() => navigate('/seo/research')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#0d9488', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🎯 SEO Research
        </button>
        <button onClick={() => setShowTemplateLibrary(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#06b6d4', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📚 Template Library
        </button>
        <button onClick={() => setShowBulkOperations(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f59e0b', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          ⚙️ Bulk Operations
        </button>
        <button onClick={() => setShowBatchStatusUpdater(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#ec4899', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📊 Batch Update
        </button>
        {/* PHASE 6: Task Dependencies & Relationships */}
        <button onClick={() => setShowDependencyLinker(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#6366f1', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🔗 Link Dependencies
        </button>
        <button onClick={() => setShowDependencyVisualization(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#14b8a6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📊 View Dependencies
        </button>
        {/* PHASE 7: Task Automation & Workflows */}
        <button onClick={() => setShowAutomationRules(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#a855f7', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          ⚙️ Automation Rules
        </button>
        <button onClick={() => setShowTaskScheduling(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f59e0b', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📅 Task Scheduling
        </button>
        <button onClick={() => setShowRecurringTasks(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#06b6d4', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🔄 Recurring Tasks
        </button>
        <button onClick={() => setShowTaskNotifications(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#ec4899', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🔔 Notifications
        </button>
        {/* TASKS 725-728: Extended Features */}
        <button onClick={() => setShowDashboardCustomization(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#8b5cf6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🎨 Customize Dashboard
        </button>
        <button onClick={() => setShowRealtimeCollaboration(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#06b6d4', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🤝 Collaboration
        </button>
        <button onClick={() => setShowAdvancedSearchFilters(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f59e0b', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🔍 Advanced Search
        </button>
        <button onClick={() => setShowMobileAppSupport(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#10b981', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📱 Mobile Support
        </button>
        {/* TASKS 721-724, 730: Testing, Documentation, Video Guide, Export Reports */}
        <button onClick={() => setShowDashboardTests(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🧪 Run Tests
        </button>
        <button onClick={() => setShowDashboardDocumentation(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📚 Documentation
        </button>
        <button onClick={() => setShowDashboardVideoGuide(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#8b5cf6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🎥 Video Guide
        </button>
        <button onClick={() => setShowExportReports(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#10b981', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📥 Export Reports
        </button>
        {/* TASKS 729, 731, 732: Custom Reports, Team Analytics, Forecasting */}
        <button onClick={() => setShowCustomReportBuilder(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#8b5cf6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📊 Custom Reports
        </button>
        <button onClick={() => setShowTeamPerformanceAnalytics(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#06b6d4', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          👥 Team Analytics
        </button>
        <button onClick={() => setShowProjectForecasting(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f59e0b', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          🔮 Forecasting
        </button>
        {/* TASKS 642, 662, 663, 664: Time Tracking, LAN QR Code */}
        <button onClick={() => setShowTaskTimeTracking(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#8b5cf6', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          ⏱️ Time Tracking
        </button>
        <button onClick={() => setShowLANQRCodeManager(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#06b6d4', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
          📱 LAN QR Code
        </button>
      </div>

      {/* PHASE 3 TASK 1: Quick Task Modal */}
      {defaultProjectId && (
        <QuickTaskModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          projectId={defaultProjectId}
          onTaskCreated={() => {
            // Refresh data after task creation
            setIsModalOpen(false)
          }}
        />
      )}

      {/* PHASE 5: Task Templates & Bulk Operations Modals */}
      {showTemplateCreator && (
        <TaskTemplateCreator
          onTemplateCreated={() => {
            setShowTemplateCreator(false)
          }}
          onClose={() => setShowTemplateCreator(false)}
        />
      )}

      {showTemplateLibrary && (
        <TemplateLibrary
          onTemplateSelect={(template) => {
            // Template selected, can be used to create task
            setShowTemplateLibrary(false)
          }}
          onClose={() => setShowTemplateLibrary(false)}
        />
      )}

      {showBulkOperations && (
        <BulkTaskOperations
          onClose={() => setShowBulkOperations(false)}
        />
      )}

      {showBatchStatusUpdater && (
        <BatchStatusUpdater
          onClose={() => setShowBatchStatusUpdater(false)}
        />
      )}

      {/* PHASE 6: Task Dependencies & Relationships Modals */}
      {showDependencyLinker && (
        <TaskDependencyLinker
          taskId={selectedTaskForDependency || defaultProjectId}
          onClose={() => setShowDependencyLinker(false)}
        />
      )}

      {showDependencyVisualization && (
        <DependencyVisualization
          taskId={selectedTaskForDependency || defaultProjectId}
          onClose={() => setShowDependencyVisualization(false)}
        />
      )}

      {/* PHASE 7: Task Automation & Workflows Modals */}
      {showAutomationRules && (
        <TaskAutomationRules
          onClose={() => setShowAutomationRules(false)}
        />
      )}

      {showTaskScheduling && (
        <TaskScheduling
          onClose={() => setShowTaskScheduling(false)}
        />
      )}

      {showRecurringTasks && (
        <RecurringTasks
          onClose={() => setShowRecurringTasks(false)}
        />
      )}

      {showTaskNotifications && (
        <TaskNotifications
          onClose={() => setShowTaskNotifications(false)}
        />
      )}

      {/* TASKS 725-728: Extended Features Modals */}
      {showDashboardCustomization && (
        <DashboardCustomization
          onClose={() => setShowDashboardCustomization(false)}
        />
      )}

      {showRealtimeCollaboration && (
        <RealtimeCollaboration
          onClose={() => setShowRealtimeCollaboration(false)}
        />
      )}

      {showAdvancedSearchFilters && (
        <AdvancedSearchFilters
          onClose={() => setShowAdvancedSearchFilters(false)}
        />
      )}

      {showMobileAppSupport && (
        <MobileAppSupport
          onClose={() => setShowMobileAppSupport(false)}
        />
      )}

      {/* TASKS 721-724, 730: Testing, Documentation, Video Guide, Export Reports Modals */}
      {showDashboardTests && (
        <DashboardTests
          onClose={() => setShowDashboardTests(false)}
        />
      )}

      {showDashboardDocumentation && (
        <DashboardDocumentation
          onClose={() => setShowDashboardDocumentation(false)}
        />
      )}

      {showDashboardVideoGuide && (
        <DashboardVideoGuide
          onClose={() => setShowDashboardVideoGuide(false)}
        />
      )}

      {showExportReports && (
        <ExportReports
          onClose={() => setShowExportReports(false)}
        />
      )}

      {/* TASKS 729, 731, 732: Custom Reports, Team Analytics, Forecasting Modals */}
      {showCustomReportBuilder && (
        <CustomReportBuilder
          onClose={() => setShowCustomReportBuilder(false)}
        />
      )}

      {showTeamPerformanceAnalytics && (
        <TeamPerformanceAnalytics
          onClose={() => setShowTeamPerformanceAnalytics(false)}
        />
      )}

      {showProjectForecasting && (
        <ProjectForecasting
          onClose={() => setShowProjectForecasting(false)}
        />
      )}

      {/* TASKS 642, 662, 663, 664: Time Tracking, LAN QR Code Modals */}
      {showTaskTimeTracking && (
        <TaskTimeTracking
          taskId="current"
          onClose={() => setShowTaskTimeTracking(false)}
        />
      )}

      {showLANQRCodeManager && (
        <LANQRCodeManager
          onClose={() => setShowLANQRCodeManager(false)}
        />
      )}

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: 'var(--sp-6)' }}>
        <div className="kpi-card">
          <div className="kpi-accent" style={{ background: 'var(--blue)' }} />
          <div className="kpi-content">
            <span className="kpi-value">{data.activeProjects}</span>
            <span className="kpi-label">Active Projects</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-accent" style={{ background: 'var(--orange)' }} />
          <div className="kpi-content">
            <span className="kpi-value">{data.openTasks}</span>
            <span className="kpi-label">Open Tasks</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-accent" style={{ background: 'var(--green)' }} />
          <div className="kpi-content">
            <span className="kpi-value">{data.doneTasks}/{data.totalTasks}</span>
            <span className="kpi-label">Tasks Done</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-accent" style={{ background: 'var(--purple)' }} />
          <div className="kpi-content">
            <span className="kpi-value">{data.socialPublished}</span>
            <span className="kpi-label">Posts Published</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-accent" style={{ background: 'var(--green)' }} />
          <div className="kpi-content">
            <span className="kpi-value">{data.socialAccounts}</span>
            <span className="kpi-label">Social Accounts</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-accent" style={{ background: data.dbHealth === 'Healthy' ? 'var(--green)' : 'var(--red)' }} />
          <div className="kpi-content">
            <span className="kpi-value">{data.dbHealth}</span>
            <span className="kpi-label">System ({data.dbActive}/{data.dbLimit} conn)</span>
          </div>
        </div>
      </div>

      {/* PHASE 4: Advanced Filtering & Search */}
      <div style={{ marginBottom: 'var(--sp-4)' }}>
        {/* Full-Text Search */}
        <FullTextSearch
          onSearchResults={(results) => {
            setSearchResults(results)
            setShowAdvancedSearch(true)
          }}
          placeholder="🔍 Search tasks by ID, title, description, status..."
        />

        {/* Filter Suggestions */}
        <FilterSuggestions
          onSuggestionApply={(filters) => {
            setAdvancedFilters(filters)
            setShowAdvancedSearch(true)
          }}
        />

        {/* Filter Presets */}
        <FilterPresets
          currentFilters={advancedFilters}
          onPresetLoad={(filters) => {
            setAdvancedFilters(filters)
            setShowAdvancedSearch(true)
          }}
        />

        {/* Advanced Multi-Select Filters */}
        <AdvancedFilters
          onFiltersChange={(filters) => {
            setAdvancedFilters(filters)
            setShowAdvancedSearch(true)
          }}
          projectId={defaultProjectId}
        />
      </div>

      {/* PHASE 3: View Tabs */}
      <div style={{ marginBottom: 'var(--sp-4)', display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: 'var(--sp-2)' }}>
        {[
          { id: 'overview', label: '📊 Overview', icon: '📊' },
          { id: 'kanban', label: '🎯 Kanban', icon: '🎯' },
          { id: 'tasks', label: '📋 Tasks', icon: '📋' },
          { id: 'alerts', label: '⚠️ Alerts', icon: '⚠️' },
          { id: 'blocking', label: '🚫 Blocking Tasks', icon: '🚫' },
          { id: 'critical', label: '🎯 Critical Path', icon: '🎯' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 4,
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              background: activeView === tab.id ? 'var(--blue)' : 'transparent',
              color: activeView === tab.id ? 'white' : 'var(--text-muted)',
              transition: 'all 0.2s ease'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* PHASE 3 TASK 2: Kanban View */}
      {activeView === 'kanban' && defaultProjectId && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <div className="opp-section">
            <div className="opp-header"><h3>🎯 Task Kanban Board</h3></div>
            <KanbanView projectId={defaultProjectId} />
          </div>
        </div>
      )}

      {/* PHASE 3 TASK 3: Task Assignment View */}
      {activeView === 'tasks' && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <div className="opp-section">
            <div className="opp-header"><h3>📋 Task Assignment</h3></div>
            <TaskAssignmentView />
          </div>
        </div>
      )}

      {/* PHASE 3 TASK 4: Overdue/At-Risk Task Alerts */}
      {activeView === 'alerts' && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <div className="opp-section">
            <div className="opp-header"><h3>⚠️ Task Alerts</h3></div>
            <OverdueTaskAlerts />
          </div>
        </div>
      )}

      {/* PHASE 6 TASK 3: Blocking Task Alerts */}
      {activeView === 'blocking' && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <div className="opp-section">
            <div className="opp-header"><h3>🚫 Blocking Tasks</h3></div>
            <BlockingTaskAlerts />
          </div>
        </div>
      )}

      {/* PHASE 6 TASK 4: Critical Path Analysis */}
      {activeView === 'critical' && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <div className="opp-section">
            <div className="opp-header"><h3>🎯 Critical Path Analysis</h3></div>
            <CriticalPathAnalysis />
          </div>
        </div>
      )}

      {/* Overview Tab - Show all sections */}
      {activeView === 'overview' && (
        <>
          {data.allSiteProjects.length > 0 && (
            <div className="opp-section" style={{ marginBottom: 'var(--sp-4)' }}>
              <div className="opp-header"><h3>🌐 All Sites — Active Projects</h3></div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {(() => {
                  const grouped = {}
                  data.allSiteProjects.forEach(p => {
                    const siteName = sites.find(s => s.id === p.site_id)?.name || 'Unassigned'
                    if (!grouped[siteName]) grouped[siteName] = []
                    grouped[siteName].push(p)
                  })
                  return Object.entries(grouped).map(([siteName, projs]) => (
                    <div key={siteName} style={{ padding: 'var(--sp-2) var(--sp-4)', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>{siteName}</div>
                      {projs.map(p => {
                        const total = Number(p.task_count || 0)
                        const done = Number(p.done_count || 0)
                        const pct = total ? Math.round((done / total) * 100) : 0
                        return (
                          <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.3rem 0', fontSize: '0.82rem' }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', width: 30 }}>#{p.id}</span>
                            <span style={{ flex: 1, fontWeight: 500 }}>{p.name}</span>
                            <div style={{ width: 80, height: 6, background: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: getProgressColor(pct), borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', width: 35, textAlign: 'right' }}>{pct}%</span>
                          </div>
                        )
                      })}
                    </div>
                  ))
                })()}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-4)' }}>
        {/* Active Projects with Filters */}
        <div className="opp-section">
          <div className="opp-header">
            <h3>📋 Active Projects</h3>
          </div>

          {/* PHASE 1 TASK 1: Status Filter Buttons */}
          <div style={{ padding: 'var(--sp-3) var(--sp-4)', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {statusOptions.map(status => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: 4,
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: statusFilter === status ? 'var(--blue)' : 'var(--gray-100)',
                  color: statusFilter === status ? 'white' : 'var(--text-muted)',
                  transition: 'all 0.2s ease'
                }}
              >
                {status}
              </button>
            ))}
          </div>

          {/* PHASE 1 TASK 2: Search Input */}
          <div style={{ padding: 'var(--sp-3) var(--sp-4)', borderBottom: '1px solid var(--border)' }}>
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {filteredProjects.length === 0 ? (
            <p style={{ padding: 'var(--sp-3)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {searchTerm || statusFilter !== 'All' ? 'No projects match your filters.' : 'No active projects.'}
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {filteredProjects.map(p => {
                const total = Number(p.task_count || 0)
                const done = Number(p.done_count || 0)
                const pct = total ? Math.round((done / total) * 100) : 0
                return (
                  <div key={p.id} style={{ padding: 'var(--sp-3) var(--sp-4)', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginRight: '0.3rem' }}>#{p.id}</span>
                          {p.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                          {done}/{total} tasks · {p.shirt_size}
                        </div>
                      </div>
                      {/* PHASE 1 TASK 4: Priority Indicator Badge */}
                      {p.priority && (
                        <span style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.5rem',
                          borderRadius: 3,
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          background: getPriorityColor(p.priority),
                          color: 'white',
                          whiteSpace: 'nowrap'
                        }}>
                          {p.priority}
                        </span>
                      )}
                    </div>
                    {/* PHASE 1 TASK 3: Completion Percentage with Color-Coded Progress Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ flex: 1, height: 6, background: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: getProgressColor(pct),
                          borderRadius: 3,
                          transition: 'width 0.3s ease'
                        }} />
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: 35, textAlign: 'right', fontWeight: 600 }}>
                        {pct}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="opp-section">
          <div className="opp-header"><h3>🔔 Recent Activity</h3></div>
          {data.recentActivity.length === 0 ? (
            <p style={{ padding: 'var(--sp-3)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No recent activity.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {data.recentActivity.map(n => (
                <div key={n.id} style={{ padding: 'var(--sp-2) var(--sp-4)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.82rem' }}>{n.message}</div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: 'var(--sp-2)' }}>{formatRelative(n.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PHASE 2: Analytics & Insights Section */}
      <div style={{ marginBottom: 'var(--sp-6)' }}>
            <div className="opp-section" style={{ marginBottom: 'var(--sp-4)' }}>
              <div className="opp-header"><h3>💚 Project Health Scores</h3></div>
              <HealthScoreWidget />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-4)', marginBottom: 'var(--sp-4)' }}>
              <div className="opp-section">
                <div className="opp-header"><h3>📈 Velocity Trend</h3></div>
                <VelocityChartWidget />
              </div>

              <div className="opp-section">
                <div className="opp-header"><h3>🔥 Burndown Chart</h3></div>
                <BurndownChartWidget />
              </div>
            </div>

            <div className="opp-section">
              <div className="opp-header"><h3>📊 Task Distribution</h3></div>
              <TaskDistributionWidget />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
