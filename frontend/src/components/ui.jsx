import React from 'react';

export function PageHeader({ title, subtitle, actions, breadcrumb }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1">
      <div>
        {breadcrumb && <div className="mb-1.5">{breadcrumb}</div>}
        <h1 className="text-[24px] leading-tight font-semibold text-[#0F172A] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-[13px] text-[#64748B] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-[#FFFFFF] rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-[#E2E8F0] ${className}`}>
      <div>
        <h2 className="text-[15px] font-semibold text-[#0F172A]">{title}</h2>
        {subtitle && <p className="text-[12px] text-[#64748B] mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white border border-transparent shadow-[0_1px_2px_rgba(37,99,235,0.2)]',
    secondary: 'bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0]',
    navy: 'bg-[#172554] hover:bg-[#1E293B] text-white border border-transparent',
    success: 'bg-[#16A34A] hover:bg-[#15803D] text-white border border-transparent',
    danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-transparent',
    ghost: 'bg-transparent hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] border border-transparent',
  };
  const sizes = {
    sm: 'h-8 px-3 text-[12px] rounded-lg',
    md: 'h-9 px-3.5 text-[13px] rounded-lg',
    lg: 'h-10 px-4 text-[14px] rounded-lg',
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export const INPUT_CLS =
  'h-9 w-full px-3 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors';

export const SELECT_CLS =
  'h-9 px-3 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors';
