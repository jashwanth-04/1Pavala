import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { PAYMENT_METHODS } from '../../constants/categories';
import { PaymentMethod } from '../../types';
import { CategoryIcon } from '../common/CategoryIcon';
import { getTodayDateString, getDateOffsetString, formatCurrency } from '../../utils/formatters';
import { PlusCircle, Calendar, CreditCard, FileText, Check, Loader2, Trash2 } from 'lucide-react';

export const AddEditExpenseModal: React.FC = () => {
  const {
    isExpenseModalOpen,
    closeExpenseModal,
    editingExpense,
    categories,
    settings,
    addExpense,
    updateExpense,
    deleteExpense,
  } = useApp();

  const [amount, setAmount] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayDateString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('UPI');
  const [note, setNote] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errors, setErrors] = useState<{ amount?: string; category?: string; date?: string }>({});

  useEffect(() => {
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setCategoryId(editingExpense.categoryId);
      setDate(editingExpense.date);
      setPaymentMethod(editingExpense.paymentMethod || 'UPI');
      setNote(editingExpense.note || '');
    } else {
      // Defaults for new expense
      setAmount('');
      setCategoryId(categories[0]?.id || 'food');
      setDate(getTodayDateString());
      setPaymentMethod('UPI');
      setNote('');
    }
    setErrors({});
    setIsSaving(false);
  }, [editingExpense, isExpenseModalOpen, categories]);

  const parsedAmountValue = Number(parseFloat(amount).toFixed(2));
  const isAmountValid = Boolean(amount && !isNaN(parsedAmountValue) && parsedAmountValue > 0);
  const isFormValid = isAmountValid && Boolean(categoryId) && Boolean(date);
  const disabledReason = !isAmountValid
    ? 'Enter an amount greater than 0 to save.'
    : !categoryId
    ? 'Choose a category to save.'
    : !date
    ? 'Select a date to save.'
    : null;

  const validate = (): boolean => {
    const newErrors: typeof errors = {};

    const parsedAmount = Number(parseFloat(amount).toFixed(2));
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      newErrors.amount = 'Please enter a valid amount greater than 0';
    }

    if (!categoryId) {
      newErrors.category = 'Please choose a category';
    }

    if (!date) {
      newErrors.date = 'Please select a date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSaving) return;

    setIsSaving(true);
    const parsedAmount = Number(parseFloat(amount).toFixed(2));

    setTimeout(() => {
      if (editingExpense) {
        updateExpense(editingExpense.id, {
          amount: parsedAmount,
          categoryId,
          date,
          paymentMethod: paymentMethod ? (paymentMethod as PaymentMethod) : undefined,
          note: note.trim() || undefined,
        });
      } else {
        addExpense({
          amount: parsedAmount,
          categoryId,
          date,
          paymentMethod: paymentMethod ? (paymentMethod as PaymentMethod) : undefined,
          note: note.trim() || undefined,
        });
      }

      setIsSaving(false);
      closeExpenseModal();
    }, 150);
  };

  const handleDeleteCurrent = () => {
    if (!editingExpense || isSaving) return;
    if (window.confirm(`Delete expense of ${settings.currencySymbol}${editingExpense.amount}?`)) {
      deleteExpense(editingExpense.id);
      closeExpenseModal();
    }
  };

  const setDateShortcut = (offsetDays: number) => {
    setDate(getDateOffsetString(offsetDays));
  };

  return (
    <Modal
      isOpen={isExpenseModalOpen}
      onClose={closeExpenseModal}
      title={editingExpense ? 'Edit Expense' : 'Record New Expense'}
      subtitle={
        editingExpense
          ? 'Modify the details of your recorded transaction'
          : 'Manually track an expense. Stored 100% locally on this device.'
      }
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {/* Amount Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Amount *
          </label>
          <div className="relative rounded-2xl shadow-xs">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 dark:text-[#8E8E93] font-bold text-xl">
              {settings.currencySymbol}
            </div>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={amount}
              onChange={(e) => {
                const val = e.target.value.replace(/,/g, '.');
                if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                  setAmount(val);
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
                }
              }}
              placeholder="0.00"
              className={`w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-white/[0.06] border rounded-2xl text-2xl font-extrabold text-[#1C1C1E] dark:text-white focus:bg-white dark:focus:bg-[#2C2C2E] focus:outline-hidden focus:ring-2 ${
                errors.amount
                  ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-500/30'
                  : 'border-slate-200 dark:border-white/[0.1] focus:border-[#214B30] dark:focus:border-[#34C759] focus:ring-[#214B30]/20 dark:focus:ring-[#34C759]/20'
              }`}
            />
          </div>
          {errors.amount && (
            <p className="text-xs text-red-500 font-medium mt-1.5">{errors.amount}</p>
          )}
        </div>

        {/* Category Selection Grid */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Category *
            </label>
            <span className="text-xs text-slate-500 dark:text-[#8E8E93]">
              {categories.find((c) => c.id === categoryId)?.name || 'Select'}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2 max-h-40 overflow-y-auto p-1.5 bg-slate-50/80 dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/[0.08] no-scrollbar">
            {categories.map((cat) => {
              const isSelected = categoryId === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    setCategoryId(cat.id);
                    if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
                  }}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                    isSelected
                      ? 'bg-white dark:bg-white/15 ring-2 ring-[#214B30] dark:ring-[#34C759] shadow-sm scale-102'
                      : 'hover:bg-white/80 dark:hover:bg-white/10 opacity-80 hover:opacity-100'
                  }`}
                >
                  <CategoryIcon category={cat} size="sm" />
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-white mt-1 truncate max-w-[55px] text-center">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.category && (
            <p className="text-xs text-red-500 font-medium mt-1.5">{errors.category}</p>
          )}
        </div>

        {/* Date Field with Quick Buttons */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Date *
            </label>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDateShortcut(0)}
                className="min-h-[44px] text-xs font-semibold px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDateShortcut(1)}
                className="min-h-[44px] text-xs font-semibold px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              >
                Yesterday
              </button>
            </div>
          </div>

          <div className="relative">
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] rounded-xl text-sm font-medium text-slate-800 dark:text-white focus:bg-white dark:focus:bg-[#2C2C2E] focus:outline-hidden focus:ring-2 focus:ring-[#214B30]/20 dark:focus:ring-[#34C759]/20 focus:border-[#214B30] dark:focus:border-[#34C759]"
            />
          </div>
          {errors.date && <p className="text-xs text-red-500 font-medium mt-1.5">{errors.date}</p>}
        </div>

        {/* Payment Method Pills (Optional) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Payment Method <span className="text-slate-400 dark:text-[#8E8E93] font-normal">(Optional)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((method) => {
              const isSelected = paymentMethod === method;
              return (
                <button
                  type="button"
                  key={method}
                  onClick={() => setPaymentMethod(isSelected ? '' : method)}
                  className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-[#214B30] dark:bg-[#34C759] text-white dark:text-[#061A0C] border-[#214B30] dark:border-[#34C759] shadow-xs'
                      : 'bg-slate-50 dark:bg-white/[0.06] text-slate-600 dark:text-[#8E8E93] border-slate-200 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.1]'
                  }`}
                >
                  {method}
                </button>
              );
            })}
          </div>
        </div>

        {/* Note / Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Note / Description <span className="text-slate-400 dark:text-[#8E8E93] font-normal">(Optional)</span>
          </label>
          <div className="relative">
            <input
              type="text"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Swiggy dinner, Metro recharge, Books"
              maxLength={120}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] rounded-xl text-sm text-slate-800 dark:text-white focus:bg-white dark:focus:bg-[#2C2C2E] focus:outline-hidden focus:ring-2 focus:ring-[#214B30]/20 dark:focus:ring-[#34C759]/20 focus:border-[#214B30] dark:focus:border-[#34C759]"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-4 border-t border-black/[0.06] dark:border-white/[0.08]">
          {!isFormValid && disabledReason && (
            <p
              id="expense-submit-disabled-reason"
              className="text-xs text-[#8E8E93] dark:text-[#AEAEB2] text-right"
            >
              {disabledReason}
            </p>
          )}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeExpenseModal}
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isFormValid || isSaving}
              aria-busy={isSaving}
              aria-describedby={!isFormValid ? 'expense-submit-disabled-reason' : undefined}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                isFormValid && !isSaving
                  ? 'bg-[#214B30] dark:bg-[#34C759] text-white dark:text-[#061A0C] hover:opacity-95 shadow-md shadow-[#214B30]/20 dark:shadow-[0_2px_14px_rgba(52,199,89,0.4)] active:scale-98 cursor-pointer'
                  : 'bg-black/[0.08] dark:bg-white/[0.1] text-[#8E8E93] cursor-not-allowed opacity-75'
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin shrink-0" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check size={16} strokeWidth={2.5} />
                  <span>{editingExpense ? 'Save Changes' : 'Record Expense'}</span>
                </>
              )}
            </button>
          </div>

          {editingExpense && (
            <div className="pt-3 mt-1 border-t border-red-200/60 dark:border-red-500/20 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#8E8E93] dark:text-[#AEAEB2]">
                Danger zone
              </span>
              <button
                type="button"
                onClick={handleDeleteCurrent}
                disabled={isSaving}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 border border-red-200/70 dark:border-red-500/30 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Trash2 size={15} />
                <span>Delete Expense</span>
              </button>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};
