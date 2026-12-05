import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Footprints,
  HeartPulse,
  Leaf,
  PawPrint,
  Scissors,
  Sparkles,
  Utensils,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BRAND } from '@/components/layout/navigation';

const HERO_IMAGE =
  'https://images.pexels.com/photos/7932592/pexels-photo-7932592.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const WALK_IMAGE =
  'https://images.pexels.com/photos/4453157/pexels-photo-4453157.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

interface RoutineItemProps {
  icon: LucideIcon;
  label: string;
  time: string;
  complete?: boolean;
}

function RoutineItem({ icon: Icon, label, time, complete = false }: RoutineItemProps) {
  return (
    <div className="flex items-center gap-3 border-b border-border/70 py-3 last:border-0">
      <div className={complete ? 'flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground' : 'flex h-8 w-8 items-center justify-center rounded-full bg-secondary/20 text-primary'}>
        {complete ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
      </div>
      <span className={complete ? 'flex-1 text-sm text-muted-foreground line-through' : 'flex-1 text-sm font-medium text-foreground'}>{label}</span>
      <span className="text-sm text-foreground/65">{time}</span>
    </div>
  );
}

function SectionKicker({ children, inverse = false }: { children: ReactNode; inverse?: boolean }) {
  return <p className={inverse ? 'text-xs font-semibold uppercase tracking-[0.18em] text-honey' : 'text-xs font-semibold uppercase tracking-[0.18em] text-primary'}>{children}</p>;
}

export function LandingPage() {
  const [plannerStep, setPlannerStep] = useState(0);
  const plannerSteps = [
    { title: 'Tell us about your pet', text: 'Milo is a 4-year-old retriever who loves long walks.' },
    { title: 'Make it fit your day', text: 'Add work hours, weekend plans, and the care that matters most.' },
    { title: 'Get a routine you own', text: 'Review, edit, and keep the plan that feels right for your family.' },
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="relative z-20 mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 py-5 sm:px-8 lg:px-10 lg:py-7">
        <Link to="/" className="flex items-center gap-3" aria-label="Pawly home">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary text-background shadow-card">
            <PawPrint className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-semibold tracking-[-0.03em]">{BRAND.name}</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-foreground/75 lg:flex" aria-label="Marketing navigation">
          <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
          <a href="#planner" className="transition-colors hover:text-foreground">AI care planner</a>
          <a href="#preview" className="transition-colors hover:text-foreground">Product preview</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Button asChild variant="ghost" className="hidden text-foreground hover:text-primary sm:inline-flex">
            <Link to="/login">Log in</Link>
          </Button>
          <Button asChild className="h-10 px-4 sm:px-5">
            <Link to="/signup">Get started <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 pb-20 pt-8 sm:px-8 md:pt-14 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-16 lg:px-10 lg:pb-28">
          <div className="max-w-xl">
            <div className="mb-7 inline-flex items-center gap-2 border-b border-border pb-3 text-sm text-muted-foreground">
              <Leaf className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Calm care for the whole pet parenthood journey</span>
            </div>
            <h1 className="max-w-[620px] font-display text-[clamp(2.8rem,6vw,5.8rem)] font-semibold leading-[1.02] tracking-[-0.065em] text-primary">
              Every little detail of their care, <span className="text-foreground/70">taken care of.</span>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-muted-foreground md:text-lg">
              From daily walks and feeding to vaccinations and vet visits, Pawly helps you organise your pet&apos;s entire care routine in one calm place.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-7">
                <Link to="/signup">Build a calmer routine <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 border-primary/20 bg-transparent px-7 text-primary hover:bg-primary hover:text-primary-foreground">
                <a href="#preview">See Pawly in action</a>
              </Button>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-foreground/75">
              <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" /> Built for real-life routines</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" /> Designed around your pet</span>
            </div>
          </div>

          <div className="relative min-h-[420px] sm:min-h-[560px]">
            <div className="absolute right-0 top-0 h-[88%] w-[88%] overflow-hidden rounded-[2rem] bg-secondary/20 shadow-pop sm:w-[82%]">
              <img src={HERO_IMAGE} alt="A pet parent gently caring for a golden retriever outdoors" className="h-full w-full object-cover object-center saturate-[0.9]" loading="eager" />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/35 via-transparent to-transparent" />
            </div>
            <div className="absolute bottom-0 left-0 w-[88%] max-w-[360px] rounded-[1.25rem] border border-white/70 bg-card/95 p-4 shadow-pop backdrop-blur sm:left-2 sm:p-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Milo&apos;s morning</p>
                  <p className="mt-1 font-display text-lg font-semibold text-foreground">A good start, together</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-honey/45 text-primary"><PawPrint className="h-4 w-4" aria-hidden="true" /></span>
              </div>
              <RoutineItem icon={Utensils} label="Breakfast" time="7:30 am" complete />
              <RoutineItem icon={Footprints} label="Morning walk" time="8:15 am" />
              <RoutineItem icon={Scissors} label="Brush coat" time="Today" />
            </div>
            <div className="absolute right-0 top-[9%] hidden items-center gap-3 rounded-full border border-white/70 bg-card/95 px-4 py-3 shadow-card backdrop-blur sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success/15"><HeartPulse className="h-4 w-4 text-success" aria-hidden="true" /></span>
              <span className="text-xs font-medium text-foreground">Care, made visible</span>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card/60" aria-label="Pawly promise">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
            <p className="max-w-xl font-display text-xl font-medium leading-snug tracking-[-0.025em] text-primary md:text-2xl">The less you have to remember, the more present you can be.</p>
            <div className="flex items-center gap-3 text-sm text-muted-foreground"><span className="h-px w-10 bg-border" /> One thoughtful home for their everyday care.</div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
          <div className="max-w-xl">
            <SectionKicker>Care, with a little more clarity</SectionKicker>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.04em] text-primary md:text-5xl">A better rhythm for the things that matter.</h2>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-stretch">
            <article className="relative overflow-hidden rounded-[1.5rem] bg-secondary/15 p-6 sm:p-9">
              <div className="relative z-10 max-w-sm">
                <SectionKicker>01 · Daily care</SectionKicker>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.035em] text-primary md:text-3xl">The everyday, made easy to follow.</h3>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">Keep feeding, walks, grooming and the small things that make your pet feel at home in one gentle checklist.</p>
              </div>
              <div className="relative z-10 mt-8 max-w-md rounded-[1rem] border border-white/80 bg-card p-4 shadow-card sm:ml-10 sm:mt-12">
                <div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">Tuesday, 12 March</p><p className="mt-1 font-display text-lg font-semibold text-primary">Milo&apos;s care plan</p></div><span className="text-xs font-medium text-success">2 of 4 done</span></div>
                <RoutineItem icon={Utensils} label="Breakfast & fresh water" time="7:30" complete />
                <RoutineItem icon={Footprints} label="Park walk" time="8:15" />
                <RoutineItem icon={Scissors} label="Brush coat" time="6:00" />
              </div>
              <div className="absolute -bottom-20 -right-14 h-64 w-64 rounded-full border-[22px] border-white/45 sm:h-80 sm:w-80" aria-hidden="true" />
            </article>

            <article id="planner" className="rounded-[1.5rem] bg-primary p-6 text-primary-foreground sm:p-9">
              <SectionKicker inverse>02 · AI care planner</SectionKicker>
              <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.035em] md:text-3xl">Start with a thought. Leave with a plan.</h3>
              <p className="mt-4 text-sm leading-7 text-primary-foreground/70">Pawly turns the way you already talk about your pet into a routine you can review and make your own.</p>
              <div className="mt-8 border border-primary-foreground/15 bg-primary-foreground/[0.07] p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm text-primary-foreground/75"><Sparkles className="h-4 w-4 text-honey" aria-hidden="true" /> Care plan studio</div>
                <div className="mt-5 min-h-[92px] border-b border-primary-foreground/15 pb-5"><p className="text-base leading-7 text-primary-foreground">{plannerSteps[plannerStep].text}</p></div>
                <div className="flex items-center justify-between pt-4"><p className="text-sm font-medium text-primary-foreground/75">{plannerSteps[plannerStep].title}</p><div className="flex gap-1.5">{plannerSteps.map((step, index) => <button key={step.title} type="button" onClick={() => setPlannerStep(index)} aria-label={`Show planner step ${index + 1}`} aria-pressed={index === plannerStep} className={index === plannerStep ? 'h-1.5 w-6 rounded-full bg-honey' : 'h-1.5 w-1.5 rounded-full bg-primary-foreground/30'} />)}</div></div>
              </div>
            </article>
          </div>

          <article className="mt-6 grid overflow-hidden rounded-[1.5rem] border border-border bg-card lg:grid-cols-[0.78fr_1.22fr]">
            <div className="relative min-h-[260px] overflow-hidden lg:min-h-[400px]"><img src={WALK_IMAGE} alt="A dog and owner walking together outdoors" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /><div className="absolute inset-0 bg-primary/15" /></div>
            <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12"><SectionKicker>03 · Health & appointments</SectionKicker><h3 className="mt-4 max-w-lg font-display text-2xl font-semibold tracking-[-0.035em] text-primary md:text-3xl">The important dates, right where you need them.</h3><p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">See what is due next, keep their records close, and feel ready for every vet visit, grooming appointment, and milestone.</p><div className="mt-8 grid gap-3 sm:grid-cols-2"><div className="rounded-[0.9rem] border border-border bg-background/70 p-4"><div className="flex items-center gap-2"><HeartPulse className="h-4 w-4 text-coral" aria-hidden="true" /><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Next vaccination</p></div><p className="mt-3 font-display text-xl font-semibold text-primary">18 Apr</p><p className="mt-1 text-sm text-foreground/70">Annual booster · Milo</p></div><div className="rounded-[0.9rem] border border-border bg-background/70 p-4"><div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" /><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Next appointment</p></div><p className="mt-3 font-display text-xl font-semibold text-primary">22 Mar</p><p className="mt-1 text-sm text-foreground/70">10:30 am · Willow Vet</p></div></div></div>
          </article>
        </section>

        <section id="preview" className="bg-muted/70 py-20 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between"><div className="max-w-xl"><SectionKicker>A look inside Pawly</SectionKicker><h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.04em] text-primary md:text-5xl">A calmer day starts with seeing the whole picture.</h2></div><p className="max-w-xs text-sm leading-6 text-muted-foreground">Illustrative demo data shown. Your real dashboard will grow around your pets.</p></div>
            <div className="mt-12 overflow-hidden rounded-[1.25rem] border border-primary/10 bg-background shadow-pop">
              <div className="flex items-center justify-between border-b border-border bg-card px-5 py-4 sm:px-7"><div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-primary text-background"><PawPrint className="h-4 w-4" aria-hidden="true" /></span><span className="font-display font-semibold text-primary">Pawly</span></div><span className="rounded-full bg-honey/45 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-warning-foreground">Demo view</span></div>
              <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[0.85fr_1.15fr] lg:p-10"><div><p className="text-xs font-medium text-muted-foreground">Tuesday, 12 March</p><h3 className="mt-2 font-display text-3xl font-semibold tracking-[-0.045em] text-primary">Good morning, Alex.</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">Here&apos;s a gentle view of what Milo needs today.</p><div className="mt-8 flex items-center gap-4 border-y border-border py-4"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-honey/45 text-primary"><PawPrint className="h-5 w-5" aria-hidden="true" /></div><div><p className="font-display font-semibold text-primary">Milo</p><p className="text-xs text-muted-foreground">Golden retriever · 4 years</p></div><ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" aria-hidden="true" /></div><div className="mt-6 flex items-center gap-3"><div className="relative h-12 w-12"><svg className="h-12 w-12 -rotate-90" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--border))" strokeWidth="4" /><circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--primary))" strokeDasharray="100.5" strokeDashoffset="24" strokeLinecap="round" strokeWidth="4" /></svg><span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-primary">76%</span></div><div><p className="text-sm font-medium text-foreground">Weekly care completion</p><p className="mt-1 text-xs text-muted-foreground">You&apos;re building a lovely rhythm.</p></div></div></div><div className="grid gap-4 sm:grid-cols-2"><div className="rounded-[1rem] border border-border bg-card p-5 sm:col-span-2"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Today&apos;s care</p><p className="mt-1 font-display text-lg font-semibold text-primary">2 of 4 complete</p></div><ClipboardCheck className="h-5 w-5 text-primary" aria-hidden="true" /></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary/20"><div className="h-full w-1/2 rounded-full bg-primary" /></div><div className="mt-3 grid gap-2 sm:grid-cols-3"><span className="flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-success" /> Breakfast</span><span className="flex items-center gap-2 text-xs text-foreground"><Clock3 className="h-3.5 w-3.5 text-primary" /> Park walk</span><span className="flex items-center gap-2 text-xs text-foreground"><Clock3 className="h-3.5 w-3.5 text-primary" /> Brush coat</span></div></div><div className="rounded-[1rem] border border-border bg-card p-5"><HeartPulse className="h-5 w-5 text-coral" aria-hidden="true" /><p className="mt-4 text-xs text-muted-foreground">Next vaccination</p><p className="mt-1 font-display text-lg font-semibold text-primary">18 Apr</p><p className="mt-1 text-xs text-muted-foreground">Annual booster</p></div><div className="rounded-[1rem] border border-border bg-card p-5"><CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /><p className="mt-4 text-xs text-muted-foreground">Next appointment</p><p className="mt-1 font-display text-lg font-semibold text-primary">22 Mar</p><p className="mt-1 text-xs text-muted-foreground">Willow Vet Clinic</p></div></div></div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28"><div className="flex flex-col items-start justify-between gap-8 border-t border-border pt-10 md:flex-row md:items-end"><div className="max-w-2xl"><SectionKicker>For every kind of pet parent</SectionKicker><h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.04em] text-primary md:text-5xl">More room for the moments that aren&apos;t on the list.</h2></div><Button asChild size="lg" className="h-12 px-7"><Link to="/signup">Make care feel lighter <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button></div></section>
      </main>

      <footer className="border-t border-border bg-card"><div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10"><Link to="/" className="flex items-center gap-2 font-display font-semibold text-primary"><PawPrint className="h-4 w-4" aria-hidden="true" /> {BRAND.name}</Link><p className="text-sm text-muted-foreground">{BRAND.tagline}</p></div></footer>
    </div>
  );
}
