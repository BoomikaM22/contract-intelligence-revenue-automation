import React from 'react';

export function PageHeader({ title, subtitle, actions, breadcrumb }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-1">
      <div>
        {breadcrumb && <div className="mb-1.5">{breadcrumb}</div>}
        <h1 className="text-[26px] leading-tight font-semibold text-[#111827] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-[13px] text-[#6B7280] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-[#FFFFFF]/95 rounded-[22px] border border-[#E6EFEF] shadow-[0_6px_24px_-6px_rgba(17,24,39,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-[#EFF4F4] ${className}`}>
      <div>
        <h2 className="text-[15px] font-semibold text-[#111827]">{title}</h2>
        {subtitle && <p className="text-[12px] text-[#6B7280] mt-0.5">{subtitle}</p>}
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
    primary: 'bg-[#176B5E] hover:bg-[#11554A] text-white border border-transparent shadow-[0_2px_8px_rgba(23,107,94,0.22)]',
    secondary: 'bg-[#FFFFFF] hover:bg-[#F3F8F7] text-[#111827] border border-[#DCE8E7] shadow-[0_1px_2px_rgba(17,24,39,0.03)]',
    navy: 'bg-[#134E45] hover:bg-[#0F3F38] text-white border border-transparent',
    success: 'bg-[#176B5E] hover:bg-[#11554A] text-white border border-transparent',
    danger: 'bg-[#E11D48] hover:bg-[#BE123C] text-white border border-transparent',
    ghost: 'bg-transparent hover:bg-[#EAF4F2] text-[#6B7280] hover:text-[#111827] border border-transparent',
  };
  const sizes = {
    sm: 'h-8 px-3.5 text-[12px] rounded-full',
    md: 'h-9 px-4 text-[13px] rounded-full',
    lg: 'h-10 px-5 text-[14px] rounded-full',
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export const INPUT_CLS =
  'h-9 w-full px-3.5 rounded-xl border border-[#DCE8E7] bg-[#FFFFFF] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#176B5E]/20 focus:border-[#176B5E] transition-colors';

export const SELECT_CLS =
  'h-9 px-3.5 rounded-full border border-[#DCE8E7] bg-[#FFFFFF] text-[13px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#176B5E]/20 focus:border-[#176B5E] transition-colors';
