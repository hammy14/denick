import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ToastProvider } from './components/Toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { SiteProvider } from './context/SiteContext'
import ErrorBoundary from './components/ErrorBoundary'
import DenickLayout from './components/DenickLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ProjectTracker from './pages/projects/ProjectTracker'
import UserManagement from './pages/manage/UserManagement'
import LoginHistory from './pages/manage/LoginHistory'
import AdminPermissions from './pages/manage/AdminPermissions'
import DatabaseManager from './pages/manage/DatabaseManager'
import EnvironmentViewer from './pages/manage/EnvironmentViewer'
import SocialMediaManager from './pages/social/SocialMediaManager'
import SocialPostsManager from './pages/social/SocialPostsManager'
import SocialCalendar from './pages/social/SocialCalendar'
import SocialAnalytics from './pages/social/SocialAnalytics'
import RedditManager from './pages/social/RedditManager'
import ContentManager from './pages/content/ContentManager'
import AffiliateManager from './pages/content/AffiliateManager'
import ArticleManager from './pages/content/ArticleManager'
import NewsManager from './pages/content/NewsManager'
import CardSparkyMetrics from './pages/CardSparkyMetrics'
import SeoResearch from './pages/seo/SeoResearch'
import SeoAuditChecklist from './pages/seo/SeoAuditChecklist'
import AnalyticsDashboard from './pages/analytics/AnalyticsDashboard'
import SiteSettings from './pages/manage/SiteSettings'
import SiteTabMatrix from './pages/manage/SiteTabMatrix'
import QRGPage from './pages/manage/QRGPage'
import PlanRequests from './pages/manage/PlanRequests'
import LogoSettings from './pages/manage/LogoSettings'
import PPLeagues from './pages/pp/PPLeagues'
import PPTeams from './pages/pp/PPTeams'
import PPPlayers from './pages/pp/PPPlayers'
import PPMatches from './pages/pp/PPMatches'
import PPArticles from './pages/pp/PPArticles'
import PPSync from './pages/pp/PPSync'
import RankTracking from './pages/monitoring/RankTracking'
import SystemMetrics from './pages/monitoring/SystemMetrics'
import SearchConsole from './pages/monitoring/SearchConsole'
import UserBehavior from './pages/monitoring/UserBehavior'
import TerminalHealth from './pages/terminal/TerminalHealth'
import TerminalControl from './pages/terminal/TerminalControl'
import TerminalAlerts from './pages/terminal/TerminalAlerts'
import TerminalLogs from './pages/terminal/TerminalLogs'
import TerminalPerformance from './pages/terminal/TerminalPerformance'
import TerminalBackup from './pages/terminal/TerminalBackup'
import TerminalConfig from './pages/terminal/TerminalConfig'
import TerminalRunbooks from './pages/terminal/TerminalRunbooks'
import TerminalDatabase from './pages/terminal/TerminalDatabase'
import CrimeStatisticsDashboard from './pages/projects/CrimeStatisticsDashboard'
import CrimeHeatmap from './pages/projects/CrimeHeatmap'
import VictimDemographicsAnalysis from './pages/projects/VictimDemographicsAnalysis'
import CrimePredictionAnalysis from './pages/projects/CrimePredictionAnalysis'
import SerialKillerProfiling from './pages/projects/SerialKillerProfiling'
import ComparativeAnalysis from './pages/projects/ComparativeAnalysis'
import PredictiveAnalyticsDashboard from './pages/projects/PredictiveAnalyticsDashboard'
import LawEnforcementResourceHub from './pages/projects/LawEnforcementResourceHub'
import CrowdsourcedDataHub from './pages/projects/CrowdsourcedDataHub'
import ResearchPaperLibrary from './pages/projects/ResearchPaperLibrary'
import EducationalHub from './pages/projects/EducationalHub'
import LearnHubReorganized from './components/LearnHub/LearnHubReorganized'
import { useSite } from './context/SiteContext'

function AppContent() {
  const { currentUser, logout } = useAuth()
  const { loadSites } = useSite()

  // Load sites once user is authenticated
  useEffect(() => {
    if (currentUser) loadSites()
  }, [currentUser, loadSites])

  if (!currentUser) return <LoginPage />

  if (currentUser.role !== 'admin' && currentUser.role !== 'viewer') {
    return (
      <div className="access-gate">
        <h1>🔒 Access Required</h1>
        <p>This portal is restricted to administrators and viewers.</p>
        <button className="btn-save" onClick={logout}>Sign Out</button>
      </div>
    )
  }

  return (
    <DenickLayout
      topbarRight={
        <div className="topbar-user">
          <span className="topbar-user-name">{currentUser.name}</span>
          <span className="badge badge-role">{currentUser.role}</span>
          <button className="topbar-signout" onClick={logout}>Sign Out</button>
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<DashboardPage />} />

        {/* Projects */}
        <Route path="/projects" element={<ProjectTracker />} />
        <Route path="/projects/crime-statistics" element={<CrimeStatisticsDashboard />} />
        <Route path="/projects/crime-heatmap" element={<CrimeHeatmap />} />
        <Route path="/projects/victim-demographics" element={<VictimDemographicsAnalysis />} />
        <Route path="/projects/crime-prediction" element={<CrimePredictionAnalysis />} />
        <Route path="/projects/serial-killer-profiling" element={<SerialKillerProfiling />} />
        <Route path="/projects/comparative-analysis" element={<ComparativeAnalysis />} />
        <Route path="/projects/predictive-analytics" element={<PredictiveAnalyticsDashboard />} />
        <Route path="/projects/law-enforcement-hub" element={<LawEnforcementResourceHub />} />
        <Route path="/projects/crowdsourced-data" element={<CrowdsourcedDataHub />} />
        <Route path="/projects/research-papers" element={<ResearchPaperLibrary />} />
        <Route path="/projects/education" element={<EducationalHub />} />
        <Route path="/projects/learn-hub" element={<LearnHubReorganized />} />
        {/* Content */}
        <Route path="/content/announcements" element={<ContentManager />} />
        <Route path="/content/tips" element={<ContentManager />} />
        <Route path="/content/news" element={<NewsManager />} />
        <Route path="/content/affiliates" element={<AffiliateManager />} />
        <Route path="/content/articles" element={<ArticleManager />} />
        <Route path="/cardsparky/metrics" element={<CardSparkyMetrics />} />
        {/* Social */}
        <Route path="/social/accounts" element={<SocialMediaManager />} />
        <Route path="/social/posts" element={<SocialPostsManager />} />
        <Route path="/social/calendar" element={<SocialCalendar />} />
        <Route path="/social/analytics" element={<SocialAnalytics />} />
        <Route path="/social/reddit" element={<RedditManager />} />
        {/* SEO & Analytics */}
        <Route path="/seo/research" element={<SeoResearch />} />
        <Route path="/seo/audit" element={<SeoAuditChecklist />} />
        <Route path="/analytics" element={<AnalyticsDashboard />} />
        {/* Monitoring */}
        <Route path="/monitoring/system" element={<SystemMetrics />} />
        <Route path="/monitoring/rank-tracking" element={<RankTracking />} />
        <Route path="/monitoring/search-console" element={<SearchConsole />} />
        <Route path="/monitoring/user-behavior" element={<UserBehavior />} />
        {/* Terminal Operations */}
        <Route path="/terminal/health" element={<TerminalHealth />} />
        <Route path="/terminal/control" element={<TerminalControl />} />
        <Route path="/terminal/alerts" element={<TerminalAlerts />} />
        <Route path="/terminal/logs" element={<TerminalLogs />} />
        <Route path="/terminal/performance" element={<TerminalPerformance />} />
        <Route path="/terminal/backup" element={<TerminalBackup />} />
        <Route path="/terminal/config" element={<TerminalConfig />} />
        <Route path="/terminal/runbooks" element={<TerminalRunbooks />} />
        <Route path="/terminal/database" element={<TerminalDatabase />} />
        {/* Soccer Beacon */}
        <Route path="/pp/leagues" element={<PPLeagues />} />
        <Route path="/pp/teams" element={<PPTeams />} />
        <Route path="/pp/players" element={<PPPlayers />} />
        <Route path="/pp/matches" element={<PPMatches />} />
        <Route path="/pp/articles" element={<PPArticles />} />
        <Route path="/pp/sync" element={<PPSync />} />
        {/* Site Management */}
        <Route path="/manage/logo" element={<LogoSettings />} />
        <Route path="/manage/sites" element={<SiteSettings />} />
        <Route path="/manage/tab-matrix" element={<SiteTabMatrix />} />
        <Route path="/manage/qrg" element={<QRGPage />} />
        <Route path="/manage/plan-requests" element={<PlanRequests />} />
        <Route path="/manage/environment" element={<EnvironmentViewer />} />
        <Route path="/manage/users" element={<UserManagement />} />
        <Route path="/manage/databases" element={<DatabaseManager />} />
        <Route path="/manage/login-history" element={<LoginHistory />} />
        <Route path="/manage/permissions" element={<AdminPermissions />} />
        {/* 404 */}
        <Route path="*" element={
          <div className="not-found">
            <h1>404</h1>
            <p>Page not found</p>
          </div>
        } />
      </Routes>
    </DenickLayout>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <SiteProvider>
            <ToastProvider>
              <AppContent />
            </ToastProvider>
          </SiteProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
