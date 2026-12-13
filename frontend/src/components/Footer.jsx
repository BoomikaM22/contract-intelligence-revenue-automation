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
  X,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { Button, INPUT_CLS, SELECT_CLS } from './ui';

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
      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] py-3.5 px-6 text-[12px] text-[#64748B]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} ContractIQ Technologies Inc. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-3">
            <a href="mailto:support@contractiq.ai" className="hover:text-[#2563EB] transition-colors">support@contractiq.ai</a>
            <span className="text-[#CBD5E1]">•</span>
            <span>+1 (415) 890-4210</span>
            <span className="text-[#CBD5E1]">•</span>
            <span>San Francisco, CA</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <>
      <footer className="mt-10 border-t border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-9">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Brand Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#172554] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <span className="font-semibold text-[15px] text-[#0F172A]">ContractIQ</span>
              </div>
              <p className="text-[12px] text-[#64748B] leading-relaxed">
                AI-Powered Contract Intelligence &amp; Revenue Automation platform combining CUAD legal extraction,
                hybrid RAG citations, and human-governed invoice &amp; PO workflows.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#BBF7D0] text-[11px] font-medium text-[#16A34A]">
                  Human-Approved Ledger
                </span>
                <span className="px-2 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] font-medium text-[#2563EB]">
                  JWT + RBAC Secured
                </span>
              </div>
            </div>

            {/* Platform Links */}
            <div className="space-y-2.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A]">Platform</h4>
              <ul className="space-y-2 text-[12px] text-[#64748B]">
                <li><Link to="/" className="hover:text-[#2563EB] transition-colors">Executive Dashboard</Link></li>
                <li><Link to="/contracts" className="hover:text-[#2563EB] transition-colors">Contract Intelligence (CUAD)</Link></li>
                <li><Link to="/invoices" className="hover:text-[#2563EB] transition-colors">Invoice &amp; PO Matching</Link></li>
                <li><Link to="/assistant" className="hover:text-[#2563EB] transition-colors">AI RAG Assistant</Link></li>
                <li><Link to="/agents" className="hover:text-[#2563EB] transition-colors">Multi-Agent Orchestrator</Link></li>
              </ul>
            </div>

            {/* Governance & Resources */}
            <div className="space-y-2.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A]">Resources &amp; Trust</h4>
              <ul className="space-y-2 text-[12px] text-[#64748B]">
                <li><Link to="/analytics" className="hover:text-[#2563EB] transition-colors">Model Precision &amp; Recall</Link></li>
                <li><Link to="/notifications" className="hover:text-[#2563EB] transition-colors">Audit Logs &amp; Alerts</Link></li>
                <li><Link to="/settings" className="hover:text-[#2563EB] transition-colors">Approval Thresholds</Link></li>
                <li>
                  <a
                    href="http://127.0.0.1:8001/docs"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#2563EB] transition-colors"
                  >
                    REST API Documentation (Swagger)
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Details */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A]">Contact &amp; Support</h4>
              <ul className="space-y-2 text-[12px] text-[#64748B]">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <a href="mailto:support@contractiq.ai" className="hover:text-[#2563EB] transition-colors">
                    support@contractiq.ai
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <a href="tel:+14158904210" className="hover:text-[#2563EB] transition-colors">
                    +1 (415) 890-4210
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>548 Market St, Suite 41200, San Francisco, CA 94104</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <span>Mon–Fri • 9:00 AM – 6:00 PM PT</span>
                </li>
              </ul>
              <Button variant="navy" size="sm" onClick={() => setContactOpen(true)}>
                <MessageSquare className="w-3.5 h-3.5" />
                Contact Support Team
              </Button>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#64748B]">
            <div>© {new Date().getFullYear()} ContractIQ Technologies Inc. • Enterprise AI Platform</div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-medium">
                <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                All Systems Operational
              </span>
              <span className="text-[#CBD5E1]">•</span>
              <span>v1.0.0</span>
            </div>
          </div>
        </div>
      </footer>

      {contactOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setContactOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] rounded-xl max-w-md w-full p-6 shadow-xl border border-[#E2E8F0] animate-modal-pop space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[16px] text-[#0F172A]">Contact ContractIQ Support</h3>
                <p className="text-[12px] text-[#64748B]">Reach our engineering &amp; finance onboarding team</p>
              </div>
              <button onClick={() => setContactOpen(false)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-[13px]">
              <input
                type="text"
                placeholder="Your Full Name"
                value={inquiry.name}
                onChange={(e) => setInquiry({ ...inquiry, name: e.target.value })}
                className={INPUT_CLS}
                required
              />
              <input
                type="email"
                placeholder="Work Email"
                value={inquiry.email}
                onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                className={INPUT_CLS}
                required
              />
              <select
                value={inquiry.topic}
                onChange={(e) => setInquiry({ ...inquiry, topic: e.target.value })}
                className={`${SELECT_CLS} w-full`}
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
                className="w-full p-3 rounded-lg border border-[#E2E8F0] bg-white text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                required
              />
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="secondary" size="sm" onClick={() => setContactOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  <Send className="w-3.5 h-3.5" /> Send Message
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
