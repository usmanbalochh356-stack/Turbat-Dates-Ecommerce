import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import type { SiteContent } from '../types.ts';
import type { PageRoute } from './Header.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface AboutViewProps {
  siteContent: SiteContent;
  onNavigate: (route: PageRoute) => void;
}

export function AboutView({ siteContent, onNavigate }: AboutViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      {/* Intro Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium text-[#665B52]">
            About Turbat Harvest · District Kech, Balochistan
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1C1512] leading-tight [text-wrap:balance]">
            {siteContent.aboutTitle}
          </h1>
          <p className="text-base text-[#4A3E35] leading-relaxed">
            {siteContent.aboutStory}
          </p>
          <div className="flex items-center gap-2 text-sm text-[#1E5631] font-medium pt-1">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>{siteContent.businessAddress}</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5DFD5]">
            <ResilientImage
              src="/src/assets/images/story_kech_oasis_1797262666849.jpg"
              alt="Kech valley palm trees and woven harvest baskets in Turbat"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Mission & Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5DFD5] rounded-xl p-8 space-y-3">
          <p className="text-xs font-semibold text-[#1E5631]">Our Mission</p>
          <h2 className="font-display text-2xl font-semibold text-[#1C1512]">
            Empowering Kech Growers Directly
          </h2>
          <p className="text-sm sm:text-base text-[#4A3E35] leading-relaxed">
            {siteContent.aboutMission}
          </p>
        </div>

        <div className="bg-white border border-[#E5DFD5] rounded-xl p-8 space-y-3">
          <p className="text-xs font-semibold text-[#1E5631]">Our Vision</p>
          <h2 className="font-display text-2xl font-semibold text-[#1C1512]">
            A Household Name Across Pakistan
          </h2>
          <p className="text-sm sm:text-base text-[#4A3E35] leading-relaxed">
            “{siteContent.aboutVision}”
          </p>
        </div>
      </div>

      {/* Quality & Sourcing Standards */}
      <div className="bg-[#F3F0EB] border border-[#E5DFD5] rounded-xl p-8 sm:p-10 space-y-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1512]">
            Orchard-to-Doorstep Quality Commitment
          </h2>
          <p className="text-sm text-[#5C4D42] mt-2">
            Every carton dispatched from our Turbat packing facility passes a four-step grading protocol before reaching couriers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: '01. Selective Picking',
              desc: 'Harvested manually from mature palms at peak khalal and rutab ripening stages.',
            },
            {
              title: '02. Natural Sun Curing',
              desc: 'Cured in clean shaded mats without artificial heating or sugar syrup glazing.',
            },
            {
              title: '03. Moisture & Size Sorting',
              desc: 'Separated into Grade A Reserve, Jumbo, and culinary tiers with strict defect removal.',
            },
            {
              title: '04. Cushioned Transit Packs',
              desc: 'Sealed in moisture-barrier pouches and reinforced cartons for long-distance courier safety.',
            },
          ].map((step) => (
            <div key={step.title} className="space-y-2">
              <CheckCircle2 className="w-5 h-5 text-[#1E5631]" />
              <h3 className="text-sm font-semibold text-[#1C1512]">{step.title}</h3>
              <p className="text-xs text-[#5C4D42] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg transition-colors cursor-pointer"
          >
            <span>Explore Our Harvest</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
