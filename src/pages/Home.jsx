import {
  SplashSection,
  HeroSection,
  EcosystemHub,
  WorkflowSection,
  EditorPreviewSection
} from "@/components/landing/Landing"
import { usePageTitle } from "@/shared/page/usePageTitle"
import Footer from "@/components/layout/Footer"

export default function Home() {
  usePageTitle(null)

  return (
    <div className="relative flex flex-col min-h-screen overflow-x-hidden">
      <SplashSection />
      <div id="hero">
        <HeroSection />
        <EcosystemHub />
        <WorkflowSection />
        <EditorPreviewSection />
      </div>
      <Footer />
    </div>
  )
}
