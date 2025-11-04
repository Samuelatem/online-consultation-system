import React, { useState } from 'react';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { usePayment } from '../../contexts/PaymentContext';
import { 
  CreditCard, 
  Lock, 
  CheckCircle, 
  AlertCircle,
  Loader
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatFCFA } from '../../utils/format';

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: '#424770',
      '::placeholder': {
        color: '#aab7c4',
      },
    },
    invalid: {
      color: '#9e2146',
    },
  },
};

const CheckoutForm = ({ appointmentData, onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { processPayment } = usePayment();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);

    const cardElement = elements.getElement(CardElement);

    try {
      // Create payment method
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (error) {
        setPaymentError(error.message);
        setIsProcessing(false);
        return;
      }

      // Process payment
      const result = await processPayment({
        amount: appointmentData.totalAmount,
        description: `Consultation with ${appointmentData.doctorName}`,
        doctorName: appointmentData.doctorName,
        appointmentId: appointmentData.appointmentId,
        paymentMethodId: paymentMethod.id
      });

      if (result.success) {
        toast.success('Payment successful!');
        onSuccess(result.payment);
      } else {
        setPaymentError(result.error);
        toast.error('Payment failed');
      }
    } catch (error) {
      setPaymentError(error.message);
      toast.error('Payment failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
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

      {/* Card Details */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Card Information
        </label>
        <div className="border border-gray-300 rounded-md p-3 bg-white">
          <CardElement options={CARD_ELEMENT_OPTIONS} />
        </div>
      </div>

      {/* Error Display */}
      {paymentError && (
        <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
          <AlertCircle className="h-5 w-5" />
          <span className="text-sm">{paymentError}</span>
        </div>
      )}

      {/* Security Notice */}
      <div className="flex items-center space-x-2 text-gray-600 text-sm">
        <Lock className="h-4 w-4" />
        <span>Your payment information is secure and encrypted</span>
      </div>

      {/* Action Buttons */}
      <div className="flex space-x-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 transition-colors font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center"
        >
          {isProcessing ? (
            <>
              <Loader className="animate-spin h-4 w-4 mr-2" />
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4 mr-2" />
              Pay {formatFCFA(appointmentData.totalAmount)}
            </>
          )}
        </button>
      </div>
    </form>
  );
};

const PaymentForm = ({ appointmentData, onSuccess, onCancel }) => {
  const { stripePromise, stripeAvailable } = usePayment();

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CreditCard className="h-8 w-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Secure Payment</h2>
          <p className="text-gray-600 mt-2">
            Complete your appointment booking with {appointmentData.doctorName}
          </p>
        </div>

        {!stripeAvailable ? (
          <div className="space-y-4">
            <div className="flex items-start space-x-2 text-amber-700 bg-amber-50 p-3 rounded-md">
              <AlertCircle className="h-5 w-5 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium">Stripe is not configured</p>
                <p className="mt-1">Set <code>VITE_STRIPE_PK</code> in a <code>.env.local</code> file and restart the dev server.</p>
                <pre className="mt-2 bg-amber-100 p-2 rounded text-xs overflow-x-auto">VITE_STRIPE_PK=pk_test_...</pre>
              </div>
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 transition-colors font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <Elements stripe={stripePromise}>
            <CheckoutForm 
              appointmentData={appointmentData}
              onSuccess={onSuccess}
              onCancel={onCancel}
            />
          </Elements>
        )}
      </div>
    </div>
  );
};

export default PaymentForm;
