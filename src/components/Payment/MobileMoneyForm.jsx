import React, { useState } from 'react';
import { 
  Smartphone, 
  Lock, 
  CheckCircle, 
  AlertCircle,
  Loader
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatFCFA } from '../../utils/format';
import axios from 'axios';

const MOBILE_OPERATORS = [
  { id: 'mtn', name: 'MTN Mobile Money', logo: '📱', color: 'bg-yellow-500' },
  { id: 'orange', name: 'Orange Money', logo: '🍊', color: 'bg-orange-500' }
];

const MobileMoneyForm = ({ appointmentData, onSuccess, onCancel }) => {
  const [selectedOperator, setSelectedOperator] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [step, setStep] = useState('select'); // select, confirm, processing, complete

  const formatPhoneNumber = (value) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, '');
    // Cameroon phone numbers: 6XXXXXXXX (9 digits)
    if (digits.length <= 9) {
      return digits;
    }
    return digits.slice(0, 9);
  };

  const handlePhoneChange = (e) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhoneNumber(formatted);
  };

  const validatePhone = () => {
    // Cameroon mobile numbers start with 6 and have 9 digits total
    return phoneNumber.length === 9 && phoneNumber.startsWith('6');
  };

  const handleOperatorSelect = (operatorId) => {
    setSelectedOperator(operatorId);
    setStep('confirm');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validatePhone()) {
      setPaymentError('Please enter a valid Cameroon mobile number (6XXXXXXXX)');
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);
    setStep('processing');

    try {
      // Create payment in database
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/payments`, {
        appointmentId: appointmentData.appointmentId,
        userId: appointmentData.userId,
        amountXAF: appointmentData.totalAmount,
        status: 'pending'
      });

      // Simulate mobile money payment processing
      // In production, this would integrate with MTN MoMo API or Orange Money API
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update payment status
      const paymentId = response.data.id;
      await axios.put(`${import.meta.env.VITE_API_URL}/api/payments/${paymentId}`, {
        status: 'succeeded'
      });

      toast.success('Payment successful!');
      setStep('complete');
      
      setTimeout(() => {
        onSuccess({
          id: paymentId,
          amount: appointmentData.totalAmount,
          operator: selectedOperator,
          phoneNumber: phoneNumber
        });
      }, 1500);

    } catch (error) {
      console.error('Payment error:', error);
      setPaymentError(error.response?.data?.error || 'Payment failed. Please try again.');
      toast.error('Payment failed');
      setStep('confirm');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBack = () => {
    if (step === 'confirm') {
      setStep('select');
      setSelectedOperator('');
      setPhoneNumber('');
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-6">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Smartphone className="h-8 w-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Mobile Money Payment</h2>
          <p className="text-gray-600 mt-2">
            Complete your appointment booking with {appointmentData.doctorName}
          </p>
        </div>

        {/* Payment Summary */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Payment Summary</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Consultation Fee</span>
              <span className="font-medium">{formatFCFA(appointmentData.consultationFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Platform Fee</span>
              <span className="font-medium">{formatFCFA(appointmentData.platformFee || 1000)}</span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between">
                <span className="font-semibold text-gray-900">Total</span>
                <span className="font-bold text-blue-600">{formatFCFA(appointmentData.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Step 1: Select Operator */}
        {step === 'select' && (
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Choose Payment Method
            </label>
            <div className="space-y-3">
              {MOBILE_OPERATORS.map(operator => (
                <button
                  key={operator.id}
                  onClick={() => handleOperatorSelect(operator.id)}
                  className="w-full border-2 border-gray-200 rounded-lg p-4 hover:border-blue-500 transition-colors flex items-center space-x-4"
                >
                  <div className={`w-12 h-12 ${operator.color} rounded-lg flex items-center justify-center text-2xl`}>
                    {operator.logo}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="font-semibold text-gray-900">{operator.name}</div>
                    <div className="text-sm text-gray-600">Pay with mobile money</div>
                  </div>
                  <div className="text-gray-400">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 transition-colors font-medium mt-4"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Step 2: Enter Phone Number */}
        {step === 'confirm' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mobile Number
              </label>
              <div className="flex items-center border border-gray-300 rounded-md px-3 py-2 bg-white">
                <span className="text-gray-600 mr-2">+237</span>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  placeholder="6 XX XX XX XX"
                  className="flex-1 outline-none"
                  maxLength="9"
                  required
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Enter your {MOBILE_OPERATORS.find(op => op.id === selectedOperator)?.name} number
              </p>
            </div>

            {paymentError && (
              <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">{paymentError}</span>
              </div>
            )}

            <div className="flex items-center space-x-2 text-gray-600 text-sm">
              <Lock className="h-4 w-4" />
              <span>Your payment information is secure and encrypted</span>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 transition-colors font-medium"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={!validatePhone() || isProcessing}
                className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center"
              >
                <Smartphone className="h-4 w-4 mr-2" />
                Pay {formatFCFA(appointmentData.totalAmount)}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Processing */}
        {step === 'processing' && (
          <div className="text-center py-8">
            <Loader className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Processing Payment</h3>
            <p className="text-gray-600">
              Please approve the payment on your phone (+237 {phoneNumber})
            </p>
            <div className="mt-6 bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                A payment request has been sent to your mobile number. 
                Please enter your PIN to complete the transaction.
              </p>
            </div>
          </div>
        )}

        {/* Step 4: Complete */}
        {step === 'complete' && (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Payment Successful!</h3>
            <p className="text-gray-600">
              Your appointment has been confirmed
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MobileMoneyForm;
