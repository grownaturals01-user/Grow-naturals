/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DashboardView } from './components/Dashboard/DashboardView';
import { TransactionsView } from './components/Transactions/TransactionsView';
import { BankAccountsView } from './components/BankAccounts/BankAccountsView';
import { CashManagementView } from './components/CashManagement/CashManagementView';
import { IncomeView } from './components/IncomeExpense/IncomeView';
import { ExpensesView } from './components/IncomeExpense/ExpensesView';
import { LoansView } from './components/Loans/LoansView';
import { RecurringPaymentsView } from './components/RecurringPayments/RecurringPaymentsView';
import { RemindersView } from './components/Reminders/RemindersView';
import { ReportsView } from './components/Reports/ReportsView';
import { SettingsView } from './components/Settings/SettingsView';
import { PrivateVaultView } from './components/PrivateVault/PrivateVaultView';

// Modals
import { AddTransactionModal } from './components/Transactions/AddTransactionModal';
import { TransferModal } from './components/BankAccounts/TransferModal';
import { LoanPaymentModal } from './components/Loans/LoanPaymentModal';
import { AddAccountModal } from './components/BankAccounts/AddAccountModal';
import { AddLoanModal } from './components/Loans/AddLoanModal';
import { AddRecurringModal } from './components/RecurringPayments/AddRecurringModal';
import { QuickExpenseModal } from './components/Common/QuickExpenseModal';
import { CreditCardManagerModal } from './components/BankAccounts/CreditCardManagerModal';
import { CsvImportModal } from './components/Transactions/CsvImportModal';
import { PrivatePinModal } from './components/PrivateVault/PrivatePinModal';
import { FixedQueriesView } from './components/SmartQueries/FixedQueriesView';
import { DeviceFrameContainer } from './components/Mobile/DeviceFrameContainer';
import { InstallAppModal } from './components/Mobile/InstallAppModal';
import { GstReportsView } from './components/GST/GstReportsView';
import { LabourAttendanceView } from './components/Labour/LabourAttendanceView';
import { CustomerRequirementsView } from './components/Requirements/CustomerRequirementsView';
import { BrochureManagementView } from './components/Brochures/BrochureManagementView';
import { ProductGalleryView } from './components/Gallery/ProductGalleryView';
import { PurchaseInvoicesView } from './components/ProductOperations/PurchaseInvoicesView';
import { UploadedInvoicesView } from './components/ProductOperations/UploadedInvoicesView';
import { ProductMasterView } from './components/ProductOperations/ProductMasterView';
import { PriceBatchHistoryView } from './components/ProductOperations/PriceBatchHistoryView';

const MainContent: React.FC = () => {
  const { activeTab, setActiveTab, appDeviceMode } = useFinance();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('collection') || params.get('brochure') || params.get('product')) {
      setActiveTab('product-gallery');
    }
  }, [setActiveTab]);

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'labour':
      case 'labour-attendance':
        return <LabourAttendanceView />;
      case 'customer-requirements':
        return <CustomerRequirementsView />;
      case 'brochures':
      case 'brochure-management':
        return <BrochureManagementView />;
      case 'purchase-invoices':
        return <PurchaseInvoicesView />;
      case 'uploaded-invoices':
        return <UploadedInvoicesView />;
      case 'product-master':
        return <ProductMasterView />;
      case 'price-history':
        return <PriceBatchHistoryView />;
      case 'product-gallery':
      case 'gallery':
        return <ProductGalleryView />;
      case 'transactions':
        return <TransactionsView />;
      case 'bank-accounts':
        return <BankAccountsView />;
      case 'cash-management':
        return <CashManagementView />;
      case 'income':
        return <IncomeView />;
      case 'expenses':
        return <ExpensesView />;
      case 'loans':
      case 'borrowings':
      case 'borrowing':
        return <LoansView />;
      case 'recurring':
        return <RecurringPaymentsView />;
      case 'reminders':
        return <RemindersView />;
      case 'reports':
        return <ReportsView />;
      case 'gst':
      case 'gst-report':
        return <GstReportsView />;
      case 'fixed-queries':
      case 'smart-queries':
        return <FixedQueriesView />;
      case 'private-vault':
        return <PrivateVaultView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] flex flex-col font-sans antialiased selection:bg-[#fae4be] selection:text-[#3c2a1d]">
      {/* Top Navigation Bar */}
      <Navbar />

      {/* Dynamic Page Content */}
      <main
        className={
          appDeviceMode === 'android' || appDeviceMode === 'iphone'
            ? 'flex-1 w-full max-w-[430px] mx-auto px-3 py-4 pb-24 border-x border-[#ece5db] bg-[#faf7f2] shadow-xl'
            : 'flex-1 p-4 sm:p-6 lg:p-8 w-full'
        }
      >
        {renderActiveView()}
      </main>

      {/* Global Pastel Footer */}
      <Footer />

      {/* Interactive Device Simulators (Android / iPhone) - rendered before modals so z-50 dialogs stay on top */}
      <DeviceFrameContainer />

      {/* Globally Mounted Modals */}
      <AddTransactionModal />
      <TransferModal />
      <LoanPaymentModal />
      <AddAccountModal />
      <AddLoanModal />
      <AddRecurringModal />
      <QuickExpenseModal />
      <CreditCardManagerModal />
      <CsvImportModal />
      <PrivatePinModal />
      <InstallAppModal />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <MainContent />
    </FinanceProvider>
  );
}
