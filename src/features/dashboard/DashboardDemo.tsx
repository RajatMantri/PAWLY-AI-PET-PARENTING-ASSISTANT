import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Footprints,
  HeartPulse,
  MoreHorizontal,
  Scissors,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDisplayName } from '@/features/auth/useProfile';

const PET_IMAGE =
  'https://images.pexels.com/photos/29140767/pexels-photo-29140767.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

interface Task {
  id: number;
  label: string;
  detail: string;
  time: string;
  icon: typeof Utensils;
}

const TASKS: Task[] = [
  { id: 1, label: 'Breakfast & fresh water', detail: '1 cup · kitchen', time: '7:30 am', icon: Utensils },
  { id: 2, label: 'Morning walk', detail: '30 min · Riverside path', time: '8:15 am', icon: Footprints },
  { id: 3, label: 'Brush coat', detail: '5 min · living room', time: '6:00 pm', icon: Scissors },
  { id: 4, label: 'Evening wind-down', detail: 'Fresh water · bedtime', time: '9:00 pm', icon: HeartPulse },
];

export function DashboardDemo() {
  const [completedTasks, setCompletedTasks] = useState<number[]>([1, 4]);
  const completedCount = completedTasks.length;
  const { initializing } = useAuth();
  const displayName = useDisplayName();

  function toggleTask(id: number) {
    setCompletedTasks((current) => current.includes(id) ? current.filter((taskId) => taskId !== id) : [...current, id]);
  }

  const greeting = getGreeting();

  return (
    <AppShell>
      <div className="space-y-8 pb-8">
        <section className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Tuesday, 12 March 2024</p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.045em] text-primary sm:text-4xl">
              {initializing ? '\u00A0' : `Good ${greeting}, ${displayName}.`}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">A clear view of Milo&apos;s day, so you can spend more of it together.</p>
          </div>
          <Button asChild className="h-11 shrink-0 px-5"><Link to="/app/pets">Add a pet <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
          <div className="overflow-hidden rounded-[1.25rem] bg-primary text-primary-foreground shadow-card">
            <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between"><div><div className="flex items-center gap-2 text-sm font-medium text-primary-foreground/75"><ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Today&apos;s care checklist</div><h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">Milo&apos;s day, at a glance.</h2><p className="mt-2 max-w-md text-sm leading-6 text-primary-foreground/75">Small steps add up. Keep the rhythm going at your own pace.</p></div><div className="flex items-center gap-4"><div className="relative h-16 w-16"><svg className="h-16 w-16 -rotate-90" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--primary-foreground) / 0.18)" strokeWidth="3" /><circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--honey))" strokeDasharray="100.5" strokeDashoffset={100.5 - (completedCount / TASKS.length) * 100.5} strokeLinecap="round" strokeWidth="3" /></svg><span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">{Math.round((completedCount / TASKS.length) * 100)}%</span></div><div><p className="text-sm font-medium">{completedCount} of {TASKS.length} complete</p><p className="mt-1 text-sm text-primary-foreground/65">You&apos;re doing great</p></div></div></div>
            <div className="bg-primary-foreground/[0.06] px-4 py-2 sm:px-8">{TASKS.map((task) => { const complete = completedTasks.includes(task.id); const Icon = task.icon; return <button key={task.id} type="button" onClick={() => toggleTask(task.id)} className="group flex w-full items-center gap-3 border-b border-primary-foreground/10 py-3 text-left last:border-0"><span className={complete ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-honey text-primary' : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/70 transition-colors group-hover:border-honey group-hover:text-honey'}>{complete ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}</span><span className="min-w-0 flex-1"><span className={complete ? 'block truncate text-sm text-primary-foreground/70 line-through' : 'block truncate text-sm font-medium text-primary-foreground'}>{task.label}</span><span className="mt-0.5 block truncate text-sm text-primary-foreground/65">{task.detail}</span></span><span className="flex shrink-0 items-center gap-2 text-sm text-primary-foreground/75"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {task.time}</span></button>; })}</div>
          </div>

          <div className="relative min-h-[300px] overflow-hidden rounded-[1.25rem] bg-secondary/20 shadow-card"><img src={PET_IMAGE} alt="Milo the golden retriever resting in warm natural light" className="absolute inset-0 h-full w-full object-cover object-[center_35%]" /><div className="absolute inset-0 bg-gradient-to-t from-primary/75 via-primary/10 to-transparent" /><div className="absolute inset-x-0 bottom-0 p-6 text-primary-foreground"><div className="flex items-end justify-between"><div><p className="text-xs font-medium text-primary-foreground/70">Your pet</p><h2 className="mt-1 font-display text-2xl font-semibold">Milo</h2><p className="mt-1 text-xs text-primary-foreground/70">Golden retriever · 4 years</p></div><button type="button" aria-label="More options for Milo" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-primary/20 transition-colors hover:bg-primary/50"><MoreHorizontal className="h-5 w-5" aria-hidden="true" /></button></div></div></div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Care overview">
          <div className="rounded-[1rem] border border-border bg-card p-5 shadow-card transition-transform duration-200 hover:-translate-y-0.5"><div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">Weekly rhythm</p><CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" /></div><p className="mt-4 font-display text-3xl font-semibold text-primary">76%</p><p className="mt-1 text-xs text-muted-foreground">care completed this week</p></div>
          <div className="rounded-[1rem] border border-border bg-card p-5 shadow-card transition-transform duration-200 hover:-translate-y-0.5"><div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">Next vaccination</p><HeartPulse className="h-5 w-5 text-coral" aria-hidden="true" /></div><p className="mt-4 font-display text-3xl font-semibold text-primary">18 Apr</p><p className="mt-1 text-xs text-muted-foreground">annual booster for Milo</p></div>
          <div className="rounded-[1rem] border border-border bg-card p-5 shadow-card transition-transform duration-200 hover:-translate-y-0.5"><div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">Appointments</p><CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /></div><p className="mt-4 font-display text-3xl font-semibold text-primary">1</p><p className="mt-1 text-xs text-muted-foreground">upcoming this month</p></div>
          <div className="rounded-[1rem] border border-border bg-card p-5 shadow-card transition-transform duration-200 hover:-translate-y-0.5"><div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">Care streak</p><Sparkles className="h-5 w-5 text-warning" aria-hidden="true" /></div><p className="mt-4 font-display text-3xl font-semibold text-primary">12 days</p><p className="mt-1 text-xs text-muted-foreground">a lovely habit taking shape</p></div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="rounded-[1.25rem] border border-border bg-card p-5 shadow-card sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Health reminder</p><h2 className="mt-2 font-display text-xl font-semibold tracking-[-0.03em] text-primary">Keep Milo&apos;s records close.</h2></div><HeartPulse className="h-5 w-5 text-coral" aria-hidden="true" /></div><div className="mt-6 flex items-center gap-4 border-y border-border py-4"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-coral/15"><HeartPulse className="h-5 w-5 text-coral" aria-hidden="true" /></div><div className="flex-1"><p className="text-sm font-medium text-foreground">Annual booster</p><p className="mt-1 text-xs text-muted-foreground">Due in 37 days · Riverside Vet</p></div><ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" /></div><Button asChild variant="outline" className="mt-5 w-full border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground"><Link to="/app/health">View health records <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button></div>
          <div className="rounded-[1.25rem] border border-border bg-card p-5 shadow-card sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Coming up</p><h2 className="mt-2 font-display text-xl font-semibold tracking-[-0.03em] text-primary">One thing on the horizon.</h2></div><CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /></div><div className="mt-6 flex items-center gap-4 border-y border-border py-4"><div className="flex h-11 w-11 flex-col items-center justify-center rounded-[10px] bg-secondary/20 text-primary"><span className="text-[9px] font-semibold uppercase">Mar</span><span className="font-display text-lg font-semibold leading-none">22</span></div><div className="flex-1"><p className="text-sm font-medium text-foreground">Routine check-up</p><p className="mt-1 text-xs text-muted-foreground">10:30 am · Willow Vet Clinic</p></div><ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" /></div><Button asChild variant="outline" className="mt-5 w-full border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground"><Link to="/app/appointments">Open appointments <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button></div>
        </section>
      </div>
    </AppShell>
  );
}

function getGreeting(): 'morning' | 'afternoon' | 'evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
