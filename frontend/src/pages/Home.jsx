import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BrainCircuit,
  BriefcaseBusiness,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  Fingerprint,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from "lucide-react";
import "./Home.css";

const features = [
  {
    icon: Users,
    title: "People, in one place",
    description:
      "Keep employee profiles, roles, departments, and team details organized in a single workspace."
  },
  {
    icon: CalendarCheck,
    title: "Attendance made clear",
    description:
      "Give your team a straightforward way to check in, check out, and review attendance history."
  },
  {
    icon: ClipboardCheck,
    title: "Tasks that move forward",
    description:
      "Assign work, set priorities and due dates, then follow progress without losing the big picture."
  },
  {
    icon: Clock3,
    title: "Leave without the back-and-forth",
    description:
      "Employees can request time off while managers review requests and keep everyone informed."
  },
  {
    icon: LayoutDashboard,
    title: "A more useful overview",
    description:
      "Bring the everyday signals of your workforce together in a dashboard built for quick decisions."
  },
  {
    icon: MessageSquareText,
    title: "Teams stay connected",
    description:
      "Keep updates and important workplace notifications close to the work they relate to."
  }
];

const workflowItems = {
  manager: [
    "See team and workforce activity",
    "Manage people, departments, and tasks",
    "Review leave and attendance"
  ],
  employee: [
    "Check your own tasks and deadlines",
    "Record attendance and request leave",
    "Stay up to date with team messages"
  ]
};

function ProductPreview() {
  return (
    <div className="pw-product-wrap" aria-label="Illustrative PulseWork dashboard preview">
      <div className="pw-preview-glow" />
      <div className="pw-product-window">
        <aside className="pw-product-sidebar">
          <div className="pw-product-brand">
            <span className="pw-mark pw-mark-small"><Users size={15} /></span>
            <span>PulseWork</span>
          </div>
          <span className="pw-sidebar-label">WORKSPACE</span>
          <div className="pw-product-link pw-product-link-active"><LayoutDashboard size={15} /> Overview</div>
          <div className="pw-product-link"><Users size={15} /> Employees</div>
          <div className="pw-product-link"><CalendarCheck size={15} /> Attendance</div>
          <div className="pw-product-link"><ClipboardCheck size={15} /> Tasks</div>
          <div className="pw-product-link"><BriefcaseBusiness size={15} /> Departments</div>
          <div className="pw-sidebar-bottom">
            <div className="pw-mini-avatar">AM</div>
            <div><strong>Alex Morgan</strong><small>Workspace manager</small></div>
          </div>
        </aside>

        <div className="pw-product-content">
          <div className="pw-product-topbar">
            <div>
              <span className="pw-kicker">YOUR WORKSPACE</span>
              <h3>Good morning, Alex <span aria-hidden="true">✦</span></h3>
            </div>
            <button type="button" className="pw-notification" aria-label="Notifications preview">
              <Bell size={16} /><i />
            </button>
          </div>

          <div className="pw-preview-summary">
            <div><span>Team overview</span><strong>Your workspace, at a glance.</strong></div>
            <span className="pw-preview-tag"><span /> Sample preview</span>
          </div>

          <div className="pw-metric-grid">
            <div className="pw-metric-card">
              <span className="pw-metric-icon"><Users size={15} /></span>
              <small>Team members</small><strong>24</strong>
              <span className="pw-metric-note">Across 4 departments</span>
            </div>
            <div className="pw-metric-card">
              <span className="pw-metric-icon pw-metric-icon-sage"><CalendarCheck size={15} /></span>
              <small>Attendance</small><strong>92<span>%</span></strong>
              <span className="pw-metric-note">Today's overview</span>
            </div>
            <div className="pw-metric-card">
              <span className="pw-metric-icon pw-metric-icon-sand"><ClipboardCheck size={15} /></span>
              <small>Open tasks</small><strong>18</strong>
              <span className="pw-metric-note">Ready to move forward</span>
            </div>
          </div>

          <div className="pw-preview-lower">
            <div className="pw-activity-card">
              <div className="pw-card-heading">
                <div><strong>Team activity</strong><small>A simple view of the week</small></div>
                <button type="button" aria-label="More activity details"><ArrowUpRight size={15} /></button>
              </div>
              <div className="pw-chart">
                {[44, 66, 52, 77, 58, 88, 69].map((height, index) => (
                  <div className="pw-chart-column" key={index}>
                    <span style={{ height: `${height}%` }} />
                    <small>{["M", "T", "W", "T", "F", "S", "S"][index]}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="pw-today-card">
              <div className="pw-card-heading">
                <div><strong>Today's focus</strong><small>Team tasks</small></div>
                <span className="pw-focus-count">03</span>
              </div>
              <div className="pw-focus-task"><i className="pw-task-dot" /><span>Review sprint plan<small>Product team</small></span><Check size={14} /></div>
              <div className="pw-focus-task"><i className="pw-task-dot pw-task-dot-alt" /><span>Prepare team update<small>People operations</small></span><Clock3 size={14} /></div>
            </div>
          </div>
        </div>
      </div>
      <div className="pw-float-note">
        <span><CheckCircle2 size={17} /></span>
        <div><strong>Everything in sync</strong><small>One calmer way to work</small></div>
      </div>
    </div>
  );
}

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="pw-landing">
      <header className="pw-header">
        <nav className="pw-nav" aria-label="Main navigation">
          <Link to="/" className="pw-brand" onClick={closeMenu}>
            <span className="pw-mark"><Users size={18} strokeWidth={2.2} /></span>
            <span>PulseWork<span className="pw-brand-ai">-AI</span></span>
          </Link>

          <button
            type="button"
            className="pw-mobile-toggle"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <div className={`pw-nav-links${menuOpen ? " pw-nav-open" : ""}`}>
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#workflow" onClick={closeMenu}>How it works</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
            <div className="pw-mobile-actions">
              <Link to="/login" className="pw-login-link" onClick={closeMenu}>Log in</Link>
              <Link to="/register" className="pw-button pw-button-dark" onClick={closeMenu}>Get started <ArrowRight size={16} /></Link>
            </div>
          </div>

          <div className="pw-nav-actions">
            <Link to="/login" className="pw-login-link">Log in</Link>
            <Link to="/register" className="pw-button pw-button-dark">Get started <ArrowRight size={16} /></Link>
          </div>
        </nav>
      </header>

      <section className="pw-hero" id="home">
        <div className="pw-hero-copy">
          <div className="pw-overline"><span className="pw-overline-dot" /> THE WORKSPACE FOR YOUR WORKFORCE</div>
          <h1>Better work starts with <span>people in sync.</span></h1>
          <p>
            Bring your people, tasks, attendance, and everyday team operations
            together in one thoughtfully simple workspace.
          </p>
          <div className="pw-hero-actions">
            <Link to="/register" className="pw-button pw-button-dark pw-button-large">Get started <ArrowRight size={17} /></Link>
            <a href="#features" className="pw-button pw-button-outline pw-button-large">Explore features <ArrowDown size={16} /></a>
          </div>
          <div className="pw-hero-proof">
            <div className="pw-proof-avatars" aria-hidden="true"><span>J</span><span>M</span><span>A</span><span>+</span></div>
            <p><strong>For people who keep teams moving.</strong><br />One workspace. A little less busywork.</p>
          </div>
        </div>
        <ProductPreview />
        <div className="pw-hero-bottom" aria-hidden="true">
          <span>PEOPLE</span><i /><span>PROGRESS</span><i /><span>PEACE OF MIND</span>
        </div>
      </section>

      <section className="pw-intro" id="about">
        <div className="pw-intro-label"><span>01</span><i /> A MORE HUMAN WAY TO MANAGE WORK</div>
        <div className="pw-intro-copy">
          <h2>Less time juggling tools.<br /><span>More time moving forward.</span></h2>
          <p>
            PulseWork-AI is an employee and workforce management workspace
            designed to make the everyday easier: from welcoming a teammate to
            checking in on a task or planning time away.
          </p>
        </div>
      </section>

      <section className="pw-features" id="features">
        <div className="pw-section-heading">
          <div>
            <div className="pw-overline">ONE WORKSPACE, THOUGHTFULLY CONNECTED</div>
            <h2>All the moving parts.<br /><span>Working together.</span></h2>
          </div>
          <p>Clear, useful tools for the moments that keep your workplace moving.</p>
        </div>
        <div className="pw-feature-grid">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article className="pw-feature-card" key={title}>
              <div className="pw-feature-top"><span className="pw-feature-icon"><Icon size={20} /></span><span>0{index + 1}</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="pw-feature-rule" />
            </article>
          ))}
        </div>
      </section>

      <section className="pw-workflow" id="workflow">
        <div className="pw-workflow-heading">
          <div className="pw-overline">BUILT FOR THE WHOLE TEAM</div>
          <h2>One team. Different days.<br /><span>One shared picture.</span></h2>
          <p>Give managers the overview they need and employees a clear home for their work.</p>
        </div>
        <div className="pw-workflow-grid">
          {[
            { key: "manager", icon: BriefcaseBusiness, title: "For managers", text: "A clearer view of the people and work you support.", className: "pw-manager-card" },
            { key: "employee", icon: Users, title: "For employees", text: "A simple place to keep your own work on track.", className: "pw-employee-card" }
          ].map(({ key, icon: Icon, title, text, className }) => (
            <article className={`pw-workflow-card ${className}`} key={key}>
              <div className="pw-workflow-card-head"><span className="pw-workflow-icon"><Icon size={19} /></span><span>0{key === "manager" ? "1" : "2"}</span></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <ul>
                {workflowItems[key].map((item) => <li key={item}><CheckCircle2 size={16} />{item}</li>)}
              </ul>
              <Link to="/register" className="pw-text-link">Find your workspace <ArrowRight size={15} /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="pw-ai-section">
        <div className="pw-ai-copy">
          <div className="pw-ai-label"><Sparkles size={14} /> INTRODUCING PULSE AI</div>
          <h2>A helpful teammate<br />for the <span>everyday questions.</span></h2>
          <p>
            Get a hand finding your way around work. Pulse AI is designed to
            help managers explore team summaries and employees check their
            own tasks and workplace guidance.
          </p>
          <Link to="/register" className="pw-button pw-button-light">Discover Pulse AI <ArrowRight size={16} /></Link>
          <span className="pw-ai-disclaimer"><LockKeyhole size={13} /> Access stays tied to your workspace role.</span>
        </div>
        <div className="pw-chat-preview" aria-label="Illustrative Pulse AI assistant preview">
          <div className="pw-chat-head">
            <span className="pw-ai-avatar"><BrainCircuit size={19} /></span>
            <div><strong>Pulse AI Assistant</strong><small><i /> Here to help with your work</small></div>
            <span className="pw-chat-menu">•••</span>
          </div>
          <div className="pw-chat-body">
            <span className="pw-chat-date">A QUICK WORKSPACE CHECK-IN</span>
            <div className="pw-chat-message pw-chat-ai">
              <span className="pw-chat-mini"><Sparkles size={12} /></span>
              <p>Hi there! I can help you find your tasks, understand a deadline, or get oriented in your workspace.</p>
            </div>
            <div className="pw-chat-message pw-chat-user"><p>What should I focus on today?</p></div>
            <div className="pw-chat-message pw-chat-ai">
              <span className="pw-chat-mini"><Sparkles size={12} /></span>
              <p>Start with your assigned tasks and upcoming due dates. Your workspace keeps them together for you.</p>
            </div>
            <div className="pw-chat-suggestions"><span>My tasks</span><span>Leave guidance</span></div>
          </div>
          <div className="pw-chat-input"><span>Ask about your workspace...</span><span><ArrowRight size={15} /></span></div>
        </div>
      </section>

      <section className="pw-security">
        <div className="pw-security-heading">
          <span className="pw-security-icon"><ShieldCheck size={23} /></span>
          <div><div className="pw-overline">BUILT WITH CARE</div><h2>Workplace tools should feel <span>trustworthy.</span></h2></div>
        </div>
        <p className="pw-security-copy">Thoughtful access and privacy are part of the experience, not an afterthought.</p>
        <div className="pw-security-points">
          <div><span><Fingerprint size={17} /></span><strong>Role-aware access</strong><small>People see the workspace areas relevant to them.</small></div>
          <div><span><LockKeyhole size={17} /></span><strong>Protected accounts</strong><small>Account access is designed with security in mind.</small></div>
          <div><span><CircleHelp size={17} /></span><strong>Helpful by design</strong><small>Clear paths make everyday actions easier to follow.</small></div>
        </div>
        <div className="pw-tech-strip"><span>WORKFORCE MANAGEMENT</span><i /><span>TEAM WORKFLOWS</span><i /><span>SECURE ACCESS</span><i /><span>AI-ASSISTED GUIDANCE</span></div>
      </section>

      <section className="pw-contact" id="contact">
        <div className="pw-contact-mark"><Users size={20} /></div>
        <div className="pw-overline">MAKE ROOM FOR BETTER WORK</div>
        <h2>Ready to bring your<br /><span>workplace together?</span></h2>
        <p>Start with a calmer, more connected way to manage the workday.</p>
        <div className="pw-contact-actions">
          <Link to="/register" className="pw-button pw-button-dark pw-button-large">Get started <ArrowRight size={17} /></Link>
          <a className="pw-button pw-button-outline pw-button-large" href="mailto:hello@pulsework.ai">Talk to our team <ArrowUpRight size={16} /></a>
        </div>
      </section>

      <footer className="pw-footer">
        <div className="pw-footer-main">
          <div className="pw-footer-brand">
            <Link to="/" className="pw-brand"><span className="pw-mark"><Users size={18} /></span><span>PulseWork<span className="pw-brand-ai">-AI</span></span></Link>
            <p>A little more clarity for the people<br />who make work happen.</p>
          </div>
          <div className="pw-footer-links">
            <div><strong>Explore</strong><a href="#features">Features</a><a href="#workflow">How it works</a><a href="#about">About</a></div>
            <div><strong>Workspace</strong><Link to="/login">Log in</Link><Link to="/register">Get started</Link><a href="mailto:hello@pulsework.ai">Contact</a></div>
          </div>
          <Link to="/register" className="pw-footer-cta">Make work feel simpler <ChevronRight size={16} /></Link>
        </div>
        <div className="pw-footer-bottom"><span>© {new Date().getFullYear()} PulseWork-AI. All rights reserved.</span><span>Made for people, and the work they do.</span></div>
      </footer>
    </main>
  );
}

export default Home;
