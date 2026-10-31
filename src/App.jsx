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
import SeoResearch from './pages/seo/SeoResearch'
import SeoAuditChecklist from './pages/seo/SeoAuditChecklist'
import AnalyticsDashboard from './pages/analytics/AnalyticsDashboard'
import DataMigration from './pages/manage/DataMigration'
import SiteSettings from './pages/manage/SiteSettings'
import PlanRequests from './pages/manage/PlanRequests'
import LogoSettings from './pages/manage/LogoSettings'
import PPLeagues from './pages/pp/PPLeagues'
import PPTeams from './pages/pp/PPTeams'
import PPPlayers from './pages/pp/PPPlayers'
import PPMatches from './pages/pp/PPMatches'
import PPArticles from './pages/pp/PPArticles'
import PPSync from './pages/pp/PPSync'
import RankTracking from './pages/monitoring/RankTracking'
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

// Phase 1: Foundation Components (Tasks 1080-1104)
import HomePage from './components/Phase1/HomePage'
import SearchNavigation from './components/Phase1/SearchNavigation'
import BrowseHubs from './components/Phase1/BrowseHubs'
import DynamicModules from './components/Phase1/DynamicModules'
import FastFilters from './components/Phase1/FastFilters'
import CasePageTemplate from './components/Phase1/CasePageTemplate'
import QuickFactsPanel from './components/Phase1/QuickFactsPanel'
import NarrativeSummary from './components/Phase1/NarrativeSummary'
import InteractiveTimeline from './components/Phase1/InteractiveTimeline'
import VictimSection from './components/Phase1/VictimSection'
import MapModule from './components/Phase1/MapModule'
import EvidenceTheories from './components/Phase1/EvidenceTheories'
import DocumentaryGuide from './components/Phase1/DocumentaryGuide'
import RelatedCases from './components/Phase1/RelatedCases'
import UpdateLog from './components/Phase1/UpdateLog'
import CasePageSEO from './components/Phase1/CasePageSEO'
import CasePagePerformance from './components/Phase1/CasePagePerformance'
import CollectionsSystem from './components/Phase1/CollectionsSystem'
import Explainers from './components/Phase1/Explainers'
import DocumentaryGuides from './components/Phase1/DocumentaryGuides'
import ComparativeEssays from './components/Phase1/ComparativeEssays'
import NewEvidenceDesk from './components/Phase1/NewEvidenceDesk'
import BeginnerPaths from './components/Phase1/BeginnerPaths'
import NewsletterInfrastructure from './components/Phase1/NewsletterInfrastructure'
import RecentlyUpdatedModule from './components/Phase1/RecentlyUpdatedModule'

// Phase 2: Personalization & Community Components (Tasks 1105-1128)
import UserAccountSystem from './components/Phase2/UserAccountSystem'
import SavedCasesLists from './components/Phase2/SavedCasesLists'
import FollowUpdatesAlerts from './components/Phase2/FollowUpdatesAlerts'
import WeeklyDigestEmail from './components/Phase2/WeeklyDigestEmail'
import OnThisDayModule from './components/Phase2/OnThisDayModule'
import CaseOfTheWeek from './components/Phase2/CaseOfTheWeek'
import PersonalizedRecommendations from './components/Phase2/PersonalizedRecommendations'
import WatchlistTracker from './components/Phase2/WatchlistTracker'
import ReadingHistory from './components/Phase2/ReadingHistory'
import DiscussionThreads from './components/Phase2/DiscussionThreads'
import TheorySubmissions from './components/Phase2/TheorySubmissions'
import ReaderContributions from './components/Phase2/ReaderContributions'
import UserProfiles from './components/Phase2/UserProfiles'
import UserBadgesAchievements from './components/Phase2/UserBadgesAchievements'
import CommunityPrompts from './components/Phase2/CommunityPrompts'
import CommunityRecognition from './components/Phase2/CommunityRecognition'
import ModerationDashboard from './components/Phase2/ModerationDashboard'
import ModerationRules from './components/Phase2/ModerationRules'
import ContentWarnings from './components/Phase2/ContentWarnings'
import CorrectionsPolicy from './components/Phase2/CorrectionsPolicy'
import MonthlyLiveEvents from './components/Phase2/MonthlyLiveEvents'
import EventCalendar from './components/Phase2/EventCalendar'
import EventRecordingArchive from './components/Phase2/EventRecordingArchive'
import CommunityGuidelines from './components/Phase2/CommunityGuidelines'

// Phase 3: Advanced Features & Analytics Components (Tasks 1129-1158)
import RichInternalLinkingStrategy from './components/Phase3/RichInternalLinkingStrategy'
import TagGraphMeaningfulTags from './components/Phase3/TagGraphMeaningfulTags'
import EntityPages from './components/Phase3/EntityPages'
import SmartRelatedContentBlocks from './components/Phase3/SmartRelatedContentBlocks'
import SearchLandingPages from './components/Phase3/SearchLandingPages'
import SchemaMarkup from './components/Phase3/SchemaMarkup'
import EvergreenGlossaryPages from './components/Phase3/EvergreenGlossaryPages'
import SEOMonitoring from './components/Phase3/SEOMonitoring'
import ContentOptimization from './components/Phase3/ContentOptimization'
import DynamicSitemap from './components/Phase3/DynamicSitemap'
import UserBehaviorAnalytics from './components/Phase3/UserBehaviorAnalytics'
import CohortAnalysis from './components/Phase3/CohortAnalysis'
import ContentPerformanceAnalytics from './components/Phase3/ContentPerformanceAnalytics'
import RecommendationPerformance from './components/Phase3/RecommendationPerformance'
import CustomAnalyticsReports from './components/Phase3/CustomAnalyticsReports'
import PremiumTier from './components/Phase3/PremiumTier'
import AdvancedFilters from './components/Phase3/AdvancedFilters'
import TimelineExports from './components/Phase3/TimelineExports'
import AdFreeReading from './components/Phase3/AdFreeReading'
import EarlyAccessCollections from './components/Phase3/EarlyAccessCollections'
import AffiliateDocumentaryGuides from './components/Phase3/AffiliateDocumentaryGuides'
import MembersOnlyBriefings from './components/Phase3/MembersOnlyBriefings'
import SponsoredContent from './components/Phase3/SponsoredContent'
import Merchandise from './components/Phase3/Merchandise'
import PremiumSubscription from './components/Phase3/PremiumSubscription'
import MobileAppPWA from './components/Phase3/MobileAppPWA'
import PushNotifications from './components/Phase3/PushNotifications'
import OfflineSupport from './components/Phase3/OfflineSupport'
import MobileOptimization from './components/Phase3/MobileOptimization'
import AppStoreDeployment from './components/Phase3/AppStoreDeployment'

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
      <div style={{ padding: '4rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔒 Access Required</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>This portal is restricted to administrators and viewers.</p>
        <button className="btn-save" onClick={logout}>Sign Out</button>
      </div>
    )
  }

  return (
    <DenickLayout
      topbarRight={
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', color: '#1e293b' }}>{currentUser.name}</span>
          <span className="badge" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>{currentUser.role}</span>
          <button onClick={logout} style={{ fontSize: '0.78rem', background: 'none', border: '1px solid #e2e8f0', borderRadius: 'var(--radius)', padding: '0.25rem 0.6rem', cursor: 'pointer', color: '#64748b' }}>Sign Out</button>
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        
        {/* Phase 1: Foundation (Tasks 1080-1104) */}
        <Route path="/phase1/home" element={<HomePage />} />
        <Route path="/phase1/search" element={<SearchNavigation />} />
        <Route path="/phase1/browse-hubs" element={<BrowseHubs />} />
        <Route path="/phase1/dynamic-modules" element={<DynamicModules />} />
        <Route path="/phase1/fast-filters" element={<FastFilters />} />
        <Route path="/phase1/case-page" element={<CasePageTemplate />} />
        <Route path="/phase1/quick-facts" element={<QuickFactsPanel />} />
        <Route path="/phase1/narrative" element={<NarrativeSummary />} />
        <Route path="/phase1/timeline" element={<InteractiveTimeline />} />
        <Route path="/phase1/victims" element={<VictimSection />} />
        <Route path="/phase1/map" element={<MapModule />} />
        <Route path="/phase1/evidence" element={<EvidenceTheories />} />
        <Route path="/phase1/documentaries" element={<DocumentaryGuide />} />
        <Route path="/phase1/related-cases" element={<RelatedCases />} />
        <Route path="/phase1/updates" element={<UpdateLog />} />
        <Route path="/phase1/seo" element={<CasePageSEO />} />
        <Route path="/phase1/performance" element={<CasePagePerformance />} />
        <Route path="/phase1/collections" element={<CollectionsSystem />} />
        <Route path="/phase1/explainers" element={<Explainers />} />
        <Route path="/phase1/doc-guides" element={<DocumentaryGuides />} />
        <Route path="/phase1/essays" element={<ComparativeEssays />} />
        <Route path="/phase1/news" element={<NewEvidenceDesk />} />
        <Route path="/phase1/beginner" element={<BeginnerPaths />} />
        <Route path="/phase1/newsletter" element={<NewsletterInfrastructure />} />
        <Route path="/phase1/recently-updated" element={<RecentlyUpdatedModule />} />
        
        {/* Phase 2: Personalization & Community (Tasks 1105-1128) */}
        <Route path="/phase2/user-account" element={<UserAccountSystem />} />
        <Route path="/phase2/saved-cases" element={<SavedCasesLists />} />
        <Route path="/phase2/follow-alerts" element={<FollowUpdatesAlerts />} />
        <Route path="/phase2/weekly-digest" element={<WeeklyDigestEmail />} />
        <Route path="/phase2/on-this-day" element={<OnThisDayModule />} />
        <Route path="/phase2/case-of-week" element={<CaseOfTheWeek />} />
        <Route path="/phase2/recommendations" element={<PersonalizedRecommendations />} />
        <Route path="/phase2/watchlist" element={<WatchlistTracker />} />
        <Route path="/phase2/reading-history" element={<ReadingHistory />} />
        <Route path="/phase2/discussions" element={<DiscussionThreads />} />
        <Route path="/phase2/theories" element={<TheorySubmissions />} />
        <Route path="/phase2/contributions" element={<ReaderContributions />} />
        <Route path="/phase2/profiles" element={<UserProfiles />} />
        <Route path="/phase2/badges" element={<UserBadgesAchievements />} />
        <Route path="/phase2/prompts" element={<CommunityPrompts />} />
        <Route path="/phase2/recognition" element={<CommunityRecognition />} />
        <Route path="/phase2/moderation" element={<ModerationDashboard />} />
        <Route path="/phase2/moderation-rules" element={<ModerationRules />} />
        <Route path="/phase2/content-warnings" element={<ContentWarnings />} />
        <Route path="/phase2/corrections" element={<CorrectionsPolicy />} />
        <Route path="/phase2/live-events" element={<MonthlyLiveEvents />} />
        <Route path="/phase2/event-calendar" element={<EventCalendar />} />
        <Route path="/phase2/event-archive" element={<EventRecordingArchive />} />
        <Route path="/phase2/guidelines" element={<CommunityGuidelines />} />
        
        {/* Phase 3: Advanced Features & Analytics (Tasks 1129-1158) */}
        <Route path="/phase3/internal-linking" element={<RichInternalLinkingStrategy />} />
        <Route path="/phase3/tag-graph" element={<TagGraphMeaningfulTags />} />
        <Route path="/phase3/entity-pages" element={<EntityPages />} />
        <Route path="/phase3/related-content" element={<SmartRelatedContentBlocks />} />
        <Route path="/phase3/search-landing" element={<SearchLandingPages />} />
        <Route path="/phase3/schema-markup" element={<SchemaMarkup />} />
        <Route path="/phase3/glossary" element={<EvergreenGlossaryPages />} />
        <Route path="/phase3/seo-monitoring" element={<SEOMonitoring />} />
        <Route path="/phase3/content-optimization" element={<ContentOptimization />} />
        <Route path="/phase3/sitemap" element={<DynamicSitemap />} />
        <Route path="/phase3/user-behavior" element={<UserBehaviorAnalytics />} />
        <Route path="/phase3/cohort-analysis" element={<CohortAnalysis />} />
        <Route path="/phase3/content-performance" element={<ContentPerformanceAnalytics />} />
        <Route path="/phase3/recommendation-performance" element={<RecommendationPerformance />} />
        <Route path="/phase3/custom-reports" element={<CustomAnalyticsReports />} />
        <Route path="/phase3/premium-tier" element={<PremiumTier />} />
        <Route path="/phase3/advanced-filters" element={<AdvancedFilters />} />
        <Route path="/phase3/timeline-exports" element={<TimelineExports />} />
        <Route path="/phase3/ad-free" element={<AdFreeReading />} />
        <Route path="/phase3/early-access" element={<EarlyAccessCollections />} />
        <Route path="/phase3/affiliate-guides" element={<AffiliateDocumentaryGuides />} />
        <Route path="/phase3/members-briefings" element={<MembersOnlyBriefings />} />
        <Route path="/phase3/sponsored-content" element={<SponsoredContent />} />
        <Route path="/phase3/merchandise" element={<Merchandise />} />
        <Route path="/phase3/premium-subscription" element={<PremiumSubscription />} />
        <Route path="/phase3/mobile-app" element={<MobileAppPWA />} />
        <Route path="/phase3/push-notifications" element={<PushNotifications />} />
        <Route path="/phase3/offline-support" element={<OfflineSupport />} />
        <Route path="/phase3/mobile-optimization" element={<MobileOptimization />} />
        <Route path="/phase3/app-store" element={<AppStoreDeployment />} />
        
        {/* Phase 2 */}
        <Route path="/projects" element={<ProjectTracker />} />
        <Route path="/projects/crime-statistics" element={<CrimeStatisticsDashboard />} />
        <Route path="/projects/crime-heatmap" element={<CrimeHeatmap />} />
        <Route path="/projects/victim-demographics" element={<VictimDemographicsAnalysis />} />
        <Route path="/projects/crime-prediction" element={<CrimePredictionAnalysis />} />
        <Route path="/projects/serial-killer-profiling" element={<SerialKillerProfiling />} />
        <Route path="/projects/comparative-analysis" element={<ComparativeAnalysis />} />
        {/* Phase 3 */}
        <Route path="/projects/predictive-analytics" element={<PredictiveAnalyticsDashboard />} />
        <Route path="/projects/law-enforcement-hub" element={<LawEnforcementResourceHub />} />
        {/* Phase 4 */}
        <Route path="/projects/crowdsourced-data" element={<CrowdsourcedDataHub />} />
        <Route path="/projects/research-papers" element={<ResearchPaperLibrary />} />
        <Route path="/projects/education" element={<EducationalHub />} />
        <Route path="/projects/learn-hub" element={<LearnHubReorganized />} />
        {/* Phase 3 — Content */}
        <Route path="/content/announcements" element={<ContentManager />} />
        <Route path="/content/tips" element={<ContentManager />} />
        <Route path="/content/affiliates" element={<AffiliateManager />} />
        {/* Phase 3 — Social */}
        <Route path="/social/accounts" element={<SocialMediaManager />} />
        <Route path="/social/posts" element={<SocialPostsManager />} />
        <Route path="/social/calendar" element={<SocialCalendar />} />
        <Route path="/social/analytics" element={<SocialAnalytics />} />
        <Route path="/social/reddit" element={<RedditManager />} />
        {/* Phase 4 — SEO & Analytics */}
        <Route path="/seo/research" element={<SeoResearch />} />
        <Route path="/seo/audit" element={<SeoAuditChecklist />} />
        <Route path="/analytics" element={<AnalyticsDashboard />} />
        {/* Monitoring */}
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
        <Route path="/manage/data-migration" element={<DataMigration />} />
        <Route path="/manage/sites" element={<SiteSettings />} />
        <Route path="/manage/plan-requests" element={<PlanRequests />} />
        <Route path="/manage/environment" element={<EnvironmentViewer />} />
        {/* Phase 2 */}
        <Route path="/manage/users" element={<UserManagement />} />
        <Route path="/manage/databases" element={<DatabaseManager />} />
        <Route path="/manage/login-history" element={<LoginHistory />} />
        <Route path="/manage/permissions" element={<AdminPermissions />} />
        {/* 404 */}
        <Route path="*" element={
          <div style={{ textAlign: 'center', padding: '4rem' }}>
            <h1 style={{ fontSize: '3rem', color: 'var(--blue)' }}>404</h1>
            <p style={{ color: 'var(--text-muted)' }}>Page not found</p>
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
              <ErrorBoundary>
                <AppContent />
              </ErrorBoundary>
            </ToastProvider>
          </SiteProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
