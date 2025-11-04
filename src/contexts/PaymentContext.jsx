import React, { createContext, useContext, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe from environment to prevent hardcoded keys and runtime failures
// when a key is absent. Use VITE_STRIPE_PK per Vite conventions.
const publishableKey = import.meta.env.VITE_STRIPE_PK || '';
const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : Promise.resolve(null);

const PaymentContext = createContext();

export const usePayment = () => {
  const context = useContext(PaymentContext);
  if (!context) {
    throw new Error('usePayment must be used within a PaymentProvider');
  }
  return context;
};

export const PaymentProvider = ({ children }) => {
  const [paymentMethods, setPaymentMethods] = useState([
    {
      id: 'pm_1234567890',
      type: 'card',
      card: {
        brand: 'visa',
        last4: '4242',
        exp_month: 12,
        exp_year: 2025
      },
      isDefault: true
    }
  ]);

  const [paymentHistory, setPaymentHistory] = useState([
    {
      id: 'pi_1234567890',
      amount: 15000,
      currency: 'xaf',
      status: 'succeeded',
      description: 'Consultation with Dr. Alain Mbarga',
      created: Date.now() - 86400000, // 1 day ago
      doctorName: 'Dr. Alain Mbarga',
      appointmentId: 1
    },
    {
      id: 'pi_0987654321',
      amount: 12000,
      currency: 'xaf',
      status: 'succeeded',
      description: 'Consultation with Dr. Amina Njoya',
      created: Date.now() - 604800000, // 1 week ago
      doctorName: 'Dr. Amina Njoya',
      appointmentId: 2
    }
  ]);

  const processPayment = async (paymentData) => {
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const payment = {
        id: `pi_${Date.now()}`,
        amount: paymentData.amount,
        currency: 'usd',
        status: 'succeeded',
        description: paymentData.description,
        created: Date.now(),
        doctorName: paymentData.doctorName,
        appointmentId: paymentData.appointmentId
      };

      setPaymentHistory(prev => [payment, ...prev]);
      
      return { success: true, payment };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const addPaymentMethod = async (paymentMethodData) => {
    try {
      // Simulate adding payment method
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newPaymentMethod = {
        id: `pm_${Date.now()}`,
        type: 'card',
        card: paymentMethodData.card,
        isDefault: paymentMethods.length === 0
      };

      setPaymentMethods(prev => [...prev, newPaymentMethod]);
      
      return { success: true, paymentMethod: newPaymentMethod };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const removePaymentMethod = async (paymentMethodId) => {
    try {
      setPaymentMethods(prev => prev.filter(pm => pm.id !== paymentMethodId));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const setDefaultPaymentMethod = async (paymentMethodId) => {
    try {
      setPaymentMethods(prev => prev.map(pm => ({
        ...pm,
        isDefault: pm.id === paymentMethodId
      })));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const value = {
    stripePromise,
    stripeAvailable: Boolean(publishableKey),
    paymentMethods,
    paymentHistory,
    processPayment,
    addPaymentMethod,
    removePaymentMethod,
    setDefaultPaymentMethod
  };

  return (
    <PaymentContext.Provider value={value}>
      {children}
    </PaymentContext.Provider>
  );
};
