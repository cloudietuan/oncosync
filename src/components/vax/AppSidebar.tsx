import { useState } from 'react';
import {
  LayoutDashboard, TestTubes, Microscope, BarChart3, FlaskConical,
  Syringe, Shield, FileDown, Dna, CheckCircle2, ChevronDown, Download, BookOpenText, Compass, GraduationCap, Lightbulb, Rocket
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useNavigate } from 'react-router-dom';

export type HelpAction = 'tour' | 'tutorial' | 'tips';

interface AppSidebarProps {
  tab: number;
  setTab: (tab: number) => void;
  onHelp?: (action: HelpAction) => void;
}

// Primary study views first; demonstration tools on simulated data sit behind "More tools".
const navGroups = [
  {
    label: 'Study',
    defaultOpen: true,
    items: [
      { title: 'Start here', icon: Rocket, tab: 11 },
      { title: 'Dashboard', icon: LayoutDashboard, tab: 0 },
      { title: 'Expression Analysis', icon: BarChart3, tab: 3 },
      { title: 'VLP Simulation', icon: FlaskConical, tab: 4 },
      { title: 'Methods & Sources', icon: BookOpenText, tab: 10 },
      { title: 'Export & Reports', icon: FileDown, tab: 7 },
    ],
  },
  {
    label: 'More tools (demo data)',
    defaultOpen: false,
    items: [
      { title: 'Lab Records', icon: TestTubes, tab: 1 },
      { title: 'Tissue Analysis', icon: Microscope, tab: 2 },
      { title: 'Immune Tracking', icon: Syringe, tab: 5 },
      { title: 'Safety Monitoring', icon: Shield, tab: 6 },
      { title: 'T-Cell Proxy', icon: Dna, tab: 8 },
      { title: 'Validation', icon: CheckCircle2, tab: 9 },
    ],
  },
];

// Unique hover animations per tab
const iconAnimations: Record<number, { scale?: number[]; rotate?: number[]; x?: number[]; y?: number[]; scaleY?: number[]; opacity?: number[] }> = {
  0: { scale: [1, 1.1, 1], rotate: [0, 360] },
  1: { y: [0, -2, 0] },
  2: { scale: [1, 1.12, 1], rotate: [0, 5, -5, 0] },
  3: { scaleY: [1, 1.12, 0.95, 1] },
  4: { rotate: [0, -8, 8, 0], y: [0, -1, 0] },
  5: { y: [0, -3, 0] },
  6: { scale: [1, 1.1, 1], opacity: [1, 0.75, 1] },
  7: { y: [0, 2, 0] },
  8: { rotate: [0, 180, 360], scale: [1, 1.08, 1] },
  9: { scale: [1, 1.15, 0.95, 1.05, 1], rotate: [0, 0, 0] },
  10: { y: [0, -2, 0] },
};

export function AppSidebar({ tab, setTab, onHelp }: AppSidebarProps) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  // The mobile sheet always shows labels, whatever the desktop collapse state.
  const collapsed = state === 'collapsed' && !isMobile;
  const select = (t: number) => {
    setTab(t);
    if (isMobile) setOpenMobile(false);
  };
  const navigate = useNavigate();

  return (
    <Sidebar collapsible="icon" className="bg-background" aria-label="Modules">
      <SidebarContent className="pt-2 gap-1">
        {navGroups.map((group) => (
          <Collapsible key={group.label} defaultOpen={group.defaultOpen || group.items.some(i => i.tab === tab)} className="group/collapsible">
            <SidebarGroup>
              {!collapsed && (
                <CollapsibleTrigger asChild>
                  <SidebarGroupLabel asChild className="cursor-pointer select-none flex items-center justify-between text-[11px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors min-h-[36px]">
                    <button type="button">
                    {group.label}
                    <ChevronDown aria-hidden="true" className="h-3 w-3 transition-transform group-data-[state=closed]/collapsible:rotate-[-90deg]" />
                    </button>
                  </SidebarGroupLabel>
                </CollapsibleTrigger>
              )}
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const isActive = tab === item.tab;
                      const hoverAnim = iconAnimations[item.tab] || { scale: 1.15 };
                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            isActive={isActive}
                            tooltip={item.title}
                            onClick={() => select(item.tab)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`h-11 md:h-9 text-[13.5px] md:text-[13px] font-medium transition-all duration-150 rounded-lg ${
                              isActive
                                ? 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold'
                                : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
                            }`}
                          >
                            <motion.div
                              whileHover={hoverAnim}
                              transition={{ duration: 0.5, ease: 'easeInOut' }}
                              className="shrink-0"
                            >
                              <item.icon aria-hidden="true" className={`h-4 w-4 transition-colors duration-300 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                            </motion.div>
                            {!collapsed && <span>{item.title}</span>}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-2 pb-4">
        {!collapsed && onHelp && (
          <p className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Help</p>
        )}
        <SidebarMenu>
          {onHelp && ([
            { action: 'tour' as const, label: 'Take the tour', icon: Compass },
            { action: 'tutorial' as const, label: 'Guided tutorial', icon: GraduationCap },
            { action: 'tips' as const, label: 'Tips for this page', icon: Lightbulb },
          ]).map(h => (
            <SidebarMenuItem key={h.action}>
              <SidebarMenuButton
                tooltip={h.label}
                onClick={() => { onHelp(h.action); if (isMobile) setOpenMobile(false); }}
                className="h-11 md:h-9 text-[12.5px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50 rounded-lg"
              >
                <h.icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{h.label}</span>}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Install App"
              onClick={() => navigate('/install')}
              className="h-11 md:h-9 text-[12.5px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50 rounded-lg"
            >
              <Download aria-hidden="true" className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Install App</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!collapsed && (
          <p className="text-[11px] text-muted-foreground px-2 pb-1 font-medium">
            OncoSync · Research prototype · Not for clinical use
          </p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
