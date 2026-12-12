import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function Footer({ compact = false }) {
  const { addToast } = useToast();
  const [contactOpen, setContactOpen] = useState(false);
  const [inquiry, setInquiry] = useState({ name: '', email: '', topic: 'Enterprise Support', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    addToast('Inquiry logged! Our team will respond at ' + inquiry.email, 'success');
    setInquiry({ name: '', email: '', topic: 'Enterprise Support', message: '' });
    setContactOpen(false);
  };

  if (compact) {
    return (
      <footer className="border-t border-slate-200 bg-white/80 backdrop-blur-sm py-4 px-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} ContractIQ Technologies Inc. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <a href="mailto:support@contractiq.ai" className="hover:text-indigo-600 transition">support@contractiq.ai</a>
            <span>•</span>
            <span>+1 (415) 890-4210</span>
            <span>•</span>
            <span>San Francisco, CA</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <>
      <footer className="mt-12 border-t border-slate-200/90 bg-white/90 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Brand Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-sm">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <span className="font-display font-bold text-base text-slate-900 flex items-center gap-1">
                  ContractIQ <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                AI-Powered Contract Intelligence &amp; Revenue Automation platform combining CUAD legal extraction,
                hybrid RAG citations, and human-governed invoice &amp; PO workflows.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                  Human-Approved Ledger
                </span>
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[10px] font-semibold text-indigo-700">
                  JWT + RBAC Secured
                </span>
              </div>
            </div>

            {/* Platform Links */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h4>
              <ul className="space-y-2 text-xs text-slate-600">
                <li><Link to="/" className="hover:text-indigo-600 transition">Executive Dashboard</Link></li>
                <li><Link to="/contracts" className="hover:text-indigo-600 transition">Contract Intelligence (CUAD)</Link></li>
                <li><Link to="/invoices" className="hover:text-indigo-600 transition">Invoice &amp; PO Matching</Link></li>
                <li><Link to="/assistant" className="hover:text-indigo-600 transition">AI RAG Assistant</Link></li>
                <li><Link to="/agents" className="hover:text-indigo-600 transition">Multi-Agent Orchestrator</Link></li>
              </ul>
            </div>

            {/* Governance & Resources */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Resources &amp; Trust</h4>
              <ul className="space-y-2 text-xs text-slate-600">
                <li><Link to="/analytics" className="hover:text-indigo-600 transition">Model Precision &amp; Recall</Link></li>
                <li><Link to="/notifications" className="hover:text-indigo-600 transition">Audit Logs &amp; Alerts</Link></li>
                <li><Link to="/settings" className="hover:text-indigo-600 transition">Approval Thresholds</Link></li>
                <li>
                  <a
                    href="http://127.0.0.1:8000/docs"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-indigo-600 transition"
                  >
                    REST API Documentation (Swagger)
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Contact &amp; Support</h4>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <a href="mailto:support@contractiq.ai" className="hover:text-indigo-600 transition">
                    support@contractiq.ai
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <a href="tel:+14158904210" className="hover:text-indigo-600 transition">
                    +1 (415) 890-4210
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <span>548 Market St, Suite 41200, San Francisco, CA 94104</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Mon–Fri • 9:00 AM – 6:00 PM PT</span>
                </li>
              </ul>
              <button
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Contact Support Team
              </button>
            </div>
          </div>

          {/* Bottom Legal Bar */}
          <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div>© {new Date().getFullYear()} ContractIQ Technologies Inc. • Enterprise AI Platform</div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                All Systems Operational
              </span>
              <span>•</span>
              <span>v1.0.0</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Contact Support Modal */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setContactOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-modal-pop space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900">Contact ContractIQ Support</h3>
                <p className="text-xs text-slate-500">Reach our engineering &amp; finance onboarding team</p>
              </div>
              <button onClick={() => setContactOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <input
                type="text"
                placeholder="Your Full Name"
                value={inquiry.name}
                onChange={(e) => setInquiry({ ...inquiry, name: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl"
                required
              />
              <input
                type="email"
                placeholder="Work Email"
                value={inquiry.email}
                onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl"
                required
              />
              <select
                value={inquiry.topic}
                onChange={(e) => setInquiry({ ...inquiry, topic: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl bg-white"
              >
                <option value="Enterprise Support">Enterprise Support</option>
                <option value="ERP / API Integration">ERP / API Integration</option>
                <option value="Security & Compliance">Security &amp; Compliance</option>
                <option value="Sales & Custom Deployment">Sales &amp; Custom Deployment</option>
              </select>
              <textarea
                rows={3}
                placeholder="How can we help?"
                value={inquiry.message}
                onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl"
                required
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" /> Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
