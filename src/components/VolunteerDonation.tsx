import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Heart, 
  CreditCard, 
  Smartphone, 
  Building, 
  Gift, 
  Users, 
  TrendingUp,
  CheckCircle,
  Star,
  Award,
  Target,
  Calendar,
  Shield
} from 'lucide-react';
import ViewportAnimation from './ViewportAnimation';

interface DonationTier {
  id: string;
  name: string;
  amount: number;
  description: string;
  benefits: string[];
  icon: React.ComponentType<any>;
  color: string;
  popular?: boolean;
}

const VolunteerDonation: React.FC = () => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [donationType, setDonationType] = useState<'one-time' | 'monthly'>('one-time');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'netbanking'>('upi');

  const donationTiers: DonationTier[] = [
    {
      id: 'supporter',
      name: 'Community Supporter',
      amount: 100,
      description: 'Help us maintain our platform and support basic operations',
      benefits: [
        'Supporter badge on profile',
        'Monthly impact reports',
        'Community newsletter'
      ],
      icon: Heart,
      color: 'bg-green-500'
    },
    {
      id: 'advocate',
      name: 'Hope Advocate',
      amount: 500,
      description: 'Enable emergency response capabilities in your area',
      benefits: [
        'Advocate badge on profile',
        'Priority customer support',
        'Quarterly video updates',
        'Early access to new features'
      ],
      icon: Users,
      color: 'bg-blue-500',
      popular: true
    },
    {
      id: 'champion',
      name: 'Ray of Hope Champion',
      amount: 1000,
      description: 'Sponsor emergency response training and equipment',
      benefits: [
        'Champion badge on profile',
        'Direct line to support team',
        'Annual impact meeting',
        'Feature request priority',
        'Tax benefits certificate'
      ],
      icon: Award,
      color: 'bg-purple-500'
    },
    {
      id: 'guardian',
      name: 'Community Guardian',
      amount: 2500,
      description: 'Fund comprehensive community safety programs',
      benefits: [
        'Guardian badge on profile',
        'Dedicated account manager',
        'Quarterly strategy calls',
        'Custom impact dashboard',
        'Recognition on website',
        'Tax benefits certificate'
      ],
      icon: Shield,
      color: 'bg-orange-500'
    }
  ];

  const quickAmounts = [50, 100, 250, 500, 1000, 2500];

  const impactStats = [
    { value: '₹2.5L+', label: 'Donated This Month', icon: TrendingUp },
    { value: '1,247', label: 'Active Donors', icon: Users },
    { value: '8,934', label: 'Lives Impacted', icon: Heart },
    { value: '99.2%', label: 'Funds to Cause', icon: Target }
  ];

  const handleDonate = () => {
    const amount = selectedAmount || parseInt(customAmount);
    if (!amount || amount < 10) {
      alert('Please select or enter a valid donation amount (minimum ₹10)');
      return;
    }

    // Simulate payment processing
    alert(`Thank you for your ₹${amount} ${donationType} donation! Redirecting to payment gateway...`);
  };

  return (
    <section className="py-16 relative">
      {/* Enhanced background with better contrast */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50/95 via-yellow-50/90 to-orange-50/95"></div>
      <div className="absolute inset-0 bg-white/20 backdrop-blur-sm"></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <ViewportAnimation animationType="fadeUp">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <Heart className="h-8 w-8 text-orange-600" />
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                Support Our Mission
              </h2>
            </div>
            <p className="text-xl text-gray-700 max-w-3xl mx-auto font-medium">
              Your donation helps us maintain our platform, train volunteers, and provide emergency response capabilities across India. Every contribution makes a difference.
            </p>
          </div>
        </ViewportAnimation>

        {/* Impact Stats */}
        <ViewportAnimation animationType="fadeUp" delay={0.2}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            {impactStats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 text-center shadow-lg border border-orange-100"
                >
                  <Icon className="h-8 w-8 text-orange-600 mx-auto mb-3" />
                  <div className="text-2xl md:text-3xl font-bold text-gray-900 mb-1">
                    {stat.value}
                  </div>
                  <div className="text-gray-700 text-sm font-medium">{stat.label}</div>
                </motion.div>
              );
            })}
          </div>
        </ViewportAnimation>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Donation Tiers */}
          <ViewportAnimation animationType="slideLeft" delay={0.4} className="lg:col-span-2">
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-orange-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Choose Your Impact Level</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {donationTiers.map((tier, index) => {
                  const Icon = tier.icon;
                  return (
                    <motion.div
                      key={tier.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1, duration: 0.5 }}
                      whileHover={{ y: -5 }}
                      className={`relative border-2 rounded-2xl p-6 cursor-pointer transition-all bg-white/90 backdrop-blur-sm ${
                        selectedAmount === tier.amount
                          ? 'border-orange-500 bg-orange-50/80 shadow-lg'
                          : 'border-gray-200 hover:border-orange-300 hover:shadow-md'
                      }`}
                      onClick={() => {
                        setSelectedAmount(tier.amount);
                        setCustomAmount('');
                      }}
                    >
                      {tier.popular && (
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                          <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg">
                            Most Popular
                          </span>
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-3 mb-4">
                        <div className={`${tier.color} p-3 rounded-xl shadow-md`}>
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900">{tier.name}</h4>
                          <p className="text-2xl font-bold text-orange-600">₹{tier.amount}</p>
                        </div>
                      </div>
                      
                      <p className="text-gray-700 mb-4 text-sm font-medium">{tier.description}</p>
                      
                      <div className="space-y-2">
                        {tier.benefits.map((benefit, idx) => (
                          <div key={idx} className="flex items-center space-x-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="text-gray-800 font-medium">{benefit}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Quick Amount Selection */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Quick Amount Selection</h4>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                  {quickAmounts.map((amount) => (
                    <button
                      key={amount}
                      onClick={() => {
                        setSelectedAmount(amount);
                        setCustomAmount('');
                      }}
                      className={`py-3 px-4 rounded-lg font-medium transition-all shadow-sm ${
                        selectedAmount === amount
                          ? 'bg-orange-500 text-white shadow-lg'
                          : 'bg-white/90 text-gray-800 hover:bg-orange-50 border border-gray-200'
                      }`}
                    >
                      ₹{amount}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Amount */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Custom Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-700 font-medium">₹</span>
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setSelectedAmount(null);
                    }}
                    className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/90 backdrop-blur-sm text-gray-900 font-medium"
                    placeholder="Enter amount"
                    min="10"
                  />
                </div>
              </div>

              {/* Donation Type */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Donation Type</h4>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setDonationType('one-time')}
                    className={`py-3 px-4 rounded-lg font-medium transition-all shadow-sm ${
                      donationType === 'one-time'
                        ? 'bg-orange-500 text-white shadow-lg'
                        : 'bg-white/90 text-gray-800 hover:bg-orange-50 border border-gray-200'
                    }`}
                  >
                    One-time Donation
                  </button>
                  <button
                    onClick={() => setDonationType('monthly')}
                    className={`py-3 px-4 rounded-lg font-medium transition-all shadow-sm ${
                      donationType === 'monthly'
                        ? 'bg-orange-500 text-white shadow-lg'
                        : 'bg-white/90 text-gray-800 hover:bg-orange-50 border border-gray-200'
                    }`}
                  >
                    Monthly Donation
                  </button>
                </div>
              </div>
            </div>
          </ViewportAnimation>

          {/* Payment Section */}
          <ViewportAnimation animationType="slideRight" delay={0.6}>
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-orange-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Complete Your Donation</h3>
              
              {/* Payment Methods */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Payment Method</h4>
                <div className="space-y-3">
                  {[
                    { id: 'upi', label: 'UPI Payment', icon: Smartphone, popular: true },
                    { id: 'card', label: 'Credit/Debit Card', icon: CreditCard },
                    { id: 'netbanking', label: 'Net Banking', icon: Building }
                  ].map((method) => {
                    const Icon = method.icon;
                    return (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id as any)}
                        className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all shadow-sm ${
                          paymentMethod === method.id
                            ? 'border-orange-500 bg-orange-50/80 shadow-md'
                            : 'border-gray-200 hover:border-orange-300 bg-white/90'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon className="h-5 w-5 text-gray-700" />
                          <span className="font-medium text-gray-900">{method.label}</span>
                          {method.popular && (
                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                              Popular
                            </span>
                          )}
                        </div>
                        <div className={`w-4 h-4 rounded-full border-2 ${
                          paymentMethod === method.id
                            ? 'border-orange-500 bg-orange-500'
                            : 'border-gray-300'
                        }`}>
                          {paymentMethod === method.id && (
                            <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Donation Summary */}
              <div className="bg-gray-50/90 backdrop-blur-sm rounded-lg p-4 mb-6 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Donation Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-700 font-medium">Amount:</span>
                    <span className="font-bold text-gray-900">₹{selectedAmount || customAmount || '0'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700 font-medium">Type:</span>
                    <span className="font-medium text-gray-900 capitalize">{donationType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700 font-medium">Processing Fee:</span>
                    <span className="font-medium text-gray-900">₹0</span>
                  </div>
                  <div className="border-t border-gray-300 pt-2 mt-2">
                    <div className="flex justify-between font-bold">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">₹{selectedAmount || customAmount || '0'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Donate Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleDonate}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white py-4 px-6 rounded-lg font-bold text-lg transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
              >
                <Heart className="h-5 w-5" />
                <span>Donate Now</span>
              </motion.button>

              {/* Security Note */}
              <div className="mt-4 text-center">
                <p className="text-xs text-gray-700 font-medium">
                  🔒 Secure payment powered by Razorpay. Your donation is tax-deductible under 80G.
                </p>
              </div>

              {/* Recent Donors */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Recent Supporters</h4>
                <div className="space-y-2">
                  {[
                    { name: 'Priya S.', amount: 500, time: '2 min ago' },
                    { name: 'Anonymous', amount: 1000, time: '5 min ago' },
                    { name: 'Rajesh K.', amount: 250, time: '8 min ago' }
                  ].map((donor, index) => (
                    <div key={index} className="flex items-center justify-between text-sm bg-white/80 p-3 rounded-lg border border-gray-100">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center">
                          <Heart className="h-3 w-3 text-orange-600" />
                        </div>
                        <span className="text-gray-800 font-medium">{donor.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-gray-900">₹{donor.amount}</div>
                        <div className="text-gray-600 text-xs">{donor.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ViewportAnimation>
        </div>
      </div>
    </section>
  );
};

export default VolunteerDonation;