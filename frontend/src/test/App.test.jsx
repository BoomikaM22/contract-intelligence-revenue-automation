import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/Login';
import Register from '../pages/Register';
import StatusBadge from '../components/StatusBadge';
import Dashboard from '../pages/Dashboard';
import Footer from '../components/Footer';
import api from '../services/api';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'usr_1', full_name: 'Alice', role: 'admin', organization_id: 'org_1', organization_name: 'Acme' },
    login: vi.fn().mockRejectedValue({ response: { data: { detail: 'Invalid credentials' } } }),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

describe('ContractIQ Frontend Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Login page and validates demo credentials button', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
    expect(screen.getByText(/Sign in to ContractIQ/i)).toBeInTheDocument();
    const demoBtn = screen.getByRole('button', { name: /Fill Demo Workspace Credentials/i });
    fireEvent.click(demoBtn);
    expect(screen.getByPlaceholderText('you@company.com')).toHaveValue('demo@contractiq.ai');
  });

  it('validates short password on Register form', async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    );
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'Bob' } });
    fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'Acme' } });
    fireEvent.change(screen.getAllByRole('textbox')[2], { target: { value: 'bob@acme.io' } });
    const pwInput = document.querySelector('input[type="password"]');
    fireEvent.change(pwInput, { target: { value: 'short' } });
    fireEvent.submit(pwInput.closest('form'));
    expect(await screen.findByText(/Password must be at least 8 characters/i)).toBeInTheDocument();
  });

  it('renders StatusBadge variants accurately', () => {
    render(
      <div>
        <StatusBadge status="Paid" />
        <StatusBadge status="Overdue" />
        <StatusBadge status="CONFIRMED_DUPLICATE" />
      </div>
    );
    expect(screen.getByText('Paid')).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByText('CONFIRMED_DUPLICATE')).toBeInTheDocument();
  });

  it('fetches and displays real backend Dashboard stats and handles API error state', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        total_contracts: 100,
        active_contracts: 85,
        expiring_contracts: 15,
        total_invoices: 500,
        total_revenue: 1250000,
        collected_revenue: 900000,
        outstanding_revenue: 350000,
        overdue_invoices: 40,
        pending_approvals: 25,
        payment_collection_rate: 72.0,
        monthly_revenue: [{ month: '2026-11', billed: 100000, collected: 80000, outstanding: 20000, collection_rate: 80.0 }],
        invoice_status_distribution: [{ status: 'Paid', count: 220, amount: 900000 }],
        aging_buckets: [{ bucket: 'Current', count: 10, amount: 50000 }],
        expiring_contracts_list: [],
        recent_activity: [],
      },
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Executive Revenue & Contract Intelligence/i)).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('$1,250,000')).toBeInTheDocument();
    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(screen.getByText('AR Aging Exposure Bar Graph')).toBeInTheDocument();
  });

  it('shows error banner when Dashboard API fails', async () => {
    vi.spyOn(api, 'get').mockRejectedValueOnce({
      response: { data: { detail: 'Database unreachable' } },
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Unable to load dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/Database unreachable/i)).toBeInTheDocument();
  });

  it('renders enterprise Footer with contact details and interactive support modal', async () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );
    expect(screen.getByText('support@contractiq.ai')).toBeInTheDocument();
    expect(screen.getByText('+91 98400 88888')).toBeInTheDocument();
    expect(screen.getByText(/Chennai, Tamil Nadu/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Contact Support Team/i }));
    expect(await screen.findByText(/Contact ContractIQ Support/i)).toBeInTheDocument();
  });
});
