import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Phone, User, LogOut, ChevronDown, Heart, List, Rocket } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import AnimatedSunLogo from './AnimatedSunLogo';
import AnimatedText from './AnimatedText';
import RequestsFeedSidebar from './RequestsFeedSidebar';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

interface HeaderProps {
  transparent?: boolean;
}

const Header: React.FC<HeaderProps> = ({ transparent = false }) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isEmergencyOpen, setIsEmergencyOpen] = React.useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false);
  const [isDonateModalOpen, setIsDonateModalOpen] = React.useState(false);
  const [isRequestsFeedOpen, setIsRequestsFeedOpen] = React.useState(false);
  const [donationAmount, setDonationAmount] = React.useState('');
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const { user, profile, signOut, needsProfileCompletion } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      setIsUserMenuOpen(false); // Close the dropdown immediately
      
      console.log('Starting logout process...');
      
      // Call the signOut function (now optimized for speed)
      await signOut();
      
      console.log('Logout successful, navigating to home...');
      
      // Navigate to home page with replace to prevent going back
      navigate('/', { replace: true });
      
    } catch (error: any) {
      console.error('Logout error:', error);
      
      // Even if logout fails, clear local state and redirect
      setIsUserMenuOpen(false);
      navigate('/', { replace: true });
      
    } finally {
      setIsLoggingOut(false);
    }
  };

  const emergencyNumbers = [
    { state: 'National Emergency', number: '112', description: 'All Emergency Services' },
    { state: 'Police', number: '100', description: 'Police Emergency' },
    { state: 'Fire', number: '101', description: 'Fire Emergency' },
    { state: 'Ambulance', number: '108', description: 'Medical Emergency' },
    { state: 'Disaster Management', number: '1078', description: 'Natural Disasters' },
    { state: 'Women Helpline', number: '1091', description: 'Women in Distress' },
    { state: 'Child Helpline', number: '1098', description: 'Child Emergency' },
    { state: 'Senior Citizens', number: '14567', description: 'Elder Care Emergency' },
  ];

  const handleEmergencyCall = (number: string) => {
    window.location.href = `tel:${number}`;
    setIsEmergencyOpen(false);
  };

  const handleDonate = () => {
    const amount = parseFloat(donationAmount);
    if (!amount || amount < 10) {
      alert('Please enter a valid donation amount (minimum ₹10)');
      return;
    }
    
    // Simulate payment processing
    alert(`Thank you for your ₹${amount} donation! Redirecting to payment gateway...`);
    setIsDonateModalOpen(false);
    setDonationAmount('');
  };

  return (
    <>
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          transparent 
            ? 'bg-gradient-to-r from-white/80 to-gray-50/80 dark:from-dark-bg-primary/90 dark:to-dark-bg-secondary/90 backdrop-blur-lg border-b border-white/20 dark:border-dark-border-subtle' 
            : 'bg-white/95 dark:bg-dark-bg-primary/95 backdrop-blur-lg shadow-lg border-b border-gray-200/50 dark:border-dark-border-subtle'
        }`}
      >
        <div className="max-w-full mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex justify-between items-center h-20 md:h-24">
            {/* Logo and Brand */}
            <Link to="/" className="flex items-center space-x-3 md:space-x-4 group">
              <motion.div
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="transition-transform duration-200"
              >
                <AnimatedSunLogo size="md" className="md:w-14 md:h-14" />
              </motion.div>
              <div className="flex flex-col">
                <motion.h1
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2, duration: 0.6 }}
                  className="text-xl md:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-yellow-600 via-orange-500 to-yellow-700 bg-clip-text text-transparent dark:from-yellow-400 dark:via-orange-400 dark:to-yellow-500"
                  style={{
                    textShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    filter: 'drop-shadow(0 1px 2px rgba(251, 191, 36, 0.3))'
                  }}
                >
                  Ray of Hope
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="text-xs md:text-sm text-gray-600 dark:text-dark-text-secondary font-medium"
                >
                  <motion.span
                    animate={{ 
                      opacity: [0.7, 1, 0.7],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  >
                    Community Support Network
                  </motion.span>
                </motion.p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center md:space-x-3 lg:space-x-4 xl:space-x-6">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
              >
                <Link 
                  to="/dashboard" 
                  className="font-medium transition-all duration-200 hover:scale-105 text-gray-700 dark:text-dark-text-secondary hover:text-orange-600 dark:hover:text-dark-interactive-primary px-2 py-1"
                >
                  Help Feed
                </Link>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
              >
                <Link 
                  to="/request-help" 
                  className="font-medium transition-all duration-200 hover:scale-105 text-gray-700 dark:text-dark-text-secondary hover:text-orange-600 dark:hover:text-dark-interactive-primary px-2 py-1"
                >
                  Request Help
                </Link>
              </motion.div>

              {/* Live Requests Feed Button */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.42, duration: 0.5 }}
              >
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsRequestsFeedOpen(true)}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 dark:from-dark-interactive-secondary dark:to-dark-interactive-secondary dark:hover:from-dark-interactive-secondaryHover dark:hover:to-dark-interactive-secondaryHover text-white px-3 py-1.5 md:px-3 md:py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-1 md:space-x-2 shadow-lg hover:shadow-xl relative text-sm md:text-base"
                >
                  <List className="h-3 w-3 md:h-4 md:w-4" />
                  <span>Live Feed</span>
                  {/* Live indicator */}
                  <div className="absolute -top-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-red-500 dark:bg-dark-status-error rounded-full animate-pulse"></div>
                </motion.button>
              </motion.div>

              {/* Donate Button */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.45, duration: 0.5 }}
              >
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsDonateModalOpen(true)}
                  className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 dark:from-dark-status-success dark:to-dark-status-success dark:hover:from-dark-status-success/90 dark:hover:to-dark-status-success/90 text-white px-3 py-1.5 md:px-3 md:py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-1 md:space-x-2 shadow-lg hover:shadow-xl text-sm md:text-base"
                >
                  <Heart className="h-3 w-3 md:h-4 md:w-4" />
                  <span>Donate</span>
                </motion.button>
              </motion.div>

              {/* Deploy Button */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.47, duration: 0.5 }}
              >
                <Link to="/deploy">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 dark:from-dark-interactive-primary dark:to-dark-interactive-primary dark:hover:from-dark-interactive-primaryHover dark:hover:to-dark-interactive-primaryHover text-white px-3 py-1.5 md:px-3 md:py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-1 md:space-x-2 shadow-lg hover:shadow-xl text-sm md:text-base"
                  >
                    <Rocket className="h-3 w-3 md:h-4 md:w-4" />
                    <span>Deploy</span>
                  </motion.button>
                </Link>
              </motion.div>

              {/* Theme Toggle */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, duration: 0.5 }}
              >
                <ThemeToggle />
              </motion.div>

              {/* Notifications */}
              {user && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.55, duration: 0.5 }}
                >
                  <NotificationBell />
                </motion.div>
              )}
              
              {/* Emergency Dropdown */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6, duration: 0.5 }}
                className="relative"
              >
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsEmergencyOpen(!isEmergencyOpen)}
                  className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 dark:from-dark-status-error dark:to-dark-status-error dark:hover:from-dark-status-error/90 dark:hover:to-dark-status-error/90 text-white px-3 py-1.5 md:px-3 md:py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-1 md:space-x-2 shadow-lg hover:shadow-xl text-sm md:text-base"
                  aria-label="Emergency Services"
                >
                  <Phone className="h-3 w-3 md:h-4 md:w-4" />
                  <span>Emergency</span>
                  <ChevronDown className={`h-3 w-3 md:h-4 md:w-4 transition-transform ${isEmergencyOpen ? 'rotate-180' : ''}`} />
                </motion.button>

                <AnimatePresence>
                  {isEmergencyOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-dark-bg-secondary rounded-xl shadow-2xl border border-gray-200 dark:border-dark-border-subtle py-2 z-50"
                    >
                      <div className="px-4 py-2 border-b border-gray-100 dark:border-dark-border-subtle">
                        <h3 className="font-semibold text-gray-900 dark:text-dark-text-primary">Emergency Services</h3>
                        <p className="text-sm text-gray-600 dark:text-dark-text-secondary">Quick access to emergency numbers</p>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {emergencyNumbers.map((emergency, index) => (
                          <motion.button
                            key={index}
                            whileHover={{ backgroundColor: 'rgba(254, 243, 199, 0.5)' }}
                            onClick={() => handleEmergencyCall(emergency.number)}
                            className="w-full px-4 py-3 text-left hover:bg-yellow-50 dark:hover:bg-dark-bg-highlight transition-colors flex items-center justify-between group"
                          >
                            <div>
                              <div className="font-medium text-gray-900 dark:text-dark-text-primary">{emergency.state}</div>
                              <div className="text-sm text-gray-600 dark:text-dark-text-secondary">{emergency.description}</div>
                            </div>
                            <div className="text-lg font-bold text-red-600 dark:text-dark-status-error group-hover:text-red-700 dark:group-hover:text-dark-status-error/90">
                              {emergency.number}
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* User Menu */}
              {user ? (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.65, duration: 0.5 }}
                  className="relative"
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors text-gray-700 dark:text-dark-text-secondary hover:bg-gray-100 dark:hover:bg-dark-bg-highlight"
                  >
                    <User className="h-4 w-4 md:h-5 md:w-5" />
                    <span className="font-medium text-sm md:text-base">{profile?.name || user.email?.split('@')[0] || 'User'}</span>
                    {needsProfileCompletion && (
                      <div className="w-2 h-2 bg-orange-500 dark:bg-dark-interactive-primary rounded-full animate-pulse"></div>
                    )}
                    <ChevronDown className={`h-3 w-3 md:h-4 md:w-4 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </motion.button>

                  <AnimatePresence>
                    {isUserMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-xl shadow-2xl border border-gray-200 dark:border-dark-border-subtle py-2 z-50"
                      >
                        {needsProfileCompletion && (
                          <Link
                            to="/complete-profile"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-dark-bg-highlight transition-colors flex items-center space-x-2 text-orange-600 dark:text-dark-interactive-primary border-b border-gray-100 dark:border-dark-border-subtle"
                          >
                            <User className="h-4 w-4" />
                            <span>Complete Profile</span>
                            <div className="w-2 h-2 bg-orange-500 dark:bg-dark-interactive-primary rounded-full animate-pulse ml-auto"></div>
                          </Link>
                        )}
                        <Link
                          to="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-dark-bg-highlight transition-colors flex items-center space-x-2 text-gray-700 dark:text-dark-text-secondary"
                        >
                          <User className="h-4 w-4" />
                          <span>Profile</span>
                        </Link>
                        <button
                          onClick={handleLogout}
                          disabled={isLoggingOut}
                          className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-dark-bg-highlight transition-colors flex items-center space-x-2 text-red-600 dark:text-dark-status-error disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isLoggingOut ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600 dark:border-dark-status-error"></div>
                              <span>Signing out...</span>
                            </>
                          ) : (
                            <>
                              <LogOut className="h-4 w-4" />
                              <span>Logout</span>
                            </>
                          )}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.65, duration: 0.5 }}
                >
                  <Link
                    to="/auth"
                    className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 dark:from-dark-interactive-primary dark:to-dark-interactive-primary dark:hover:from-dark-interactive-primaryHover dark:hover:to-dark-interactive-primaryHover text-white px-3 py-1.5 md:px-4 md:py-2 rounded-lg font-medium transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105 text-sm md:text-base"
                  >
                    Sign In
                  </Link>
                </motion.div>
              )}
            </nav>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center space-x-3">
              <ThemeToggle size="sm" />
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.5 }}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-lg transition-colors text-gray-600 dark:text-dark-text-secondary hover:bg-gray-100 dark:hover:bg-dark-bg-highlight"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </motion.button>
            </div>
          </div>

          {/* Mobile Menu */}
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="md:hidden bg-white/95 dark:bg-dark-bg-primary/95 backdrop-blur-md border-t border-gray-200 dark:border-dark-border-subtle py-4"
              >
                <nav className="flex flex-col space-y-4">
                  <Link 
                    to="/dashboard" 
                    className="text-gray-700 dark:text-dark-text-secondary hover:text-orange-600 dark:hover:text-dark-interactive-primary font-medium px-4 py-2 transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Help Feed
                  </Link>
                  <Link 
                    to="/request-help" 
                    className="text-gray-700 dark:text-dark-text-secondary hover:text-orange-600 dark:hover:text-dark-interactive-primary font-medium px-4 py-2 transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Request Help
                  </Link>
                  
                  {/* Mobile Live Feed Button */}
                  <button
                    onClick={() => {
                      setIsRequestsFeedOpen(true);
                      setIsMenuOpen(false);
                    }}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-dark-interactive-secondary dark:to-dark-interactive-secondary text-white px-4 py-2 rounded-lg font-medium transition-colors mx-4 text-center flex items-center justify-center space-x-2"
                  >
                    <List className="h-4 w-4" />
                    <span>Live Feed</span>
                  </button>
                  
                  {/* Mobile Deploy Button */}
                  <Link
                    to="/deploy"
                    onClick={() => setIsMenuOpen(false)}
                    className="bg-gradient-to-r from-purple-500 to-purple-600 dark:from-dark-interactive-primary dark:to-dark-interactive-primary text-white px-4 py-2 rounded-lg font-medium transition-colors mx-4 text-center flex items-center justify-center space-x-2"
                  >
                    <Rocket className="h-4 w-4" />
                    <span>Deploy</span>
                  </Link>
                  
                  {/* Mobile Donate Button */}
                  <button
                    onClick={() => {
                      setIsDonateModalOpen(true);
                      setIsMenuOpen(false);
                    }}
                    className="bg-gradient-to-r from-green-500 to-green-600 dark:from-dark-status-success dark:to-dark-status-success text-white px-4 py-2 rounded-lg font-medium transition-colors mx-4 text-center flex items-center justify-center space-x-2"
                  >
                    <Heart className="h-4 w-4" />
                    <span>Donate</span>
                  </button>
                  
                  {/* Mobile Emergency Numbers */}
                  <div className="px-4 py-2 border-t border-gray-200 dark:border-dark-border-subtle">
                    <h3 className="font-semibold text-gray-900 dark:text-dark-text-primary mb-2">Emergency Services</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {emergencyNumbers.slice(0, 4).map((emergency, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            handleEmergencyCall(emergency.number);
                            setIsMenuOpen(false);
                          }}
                          className="bg-red-500 hover:bg-red-600 dark:bg-dark-status-error dark:hover:bg-dark-status-error/90 text-white px-3 py-2 rounded-lg font-medium transition-colors text-sm"
                        >
                          {emergency.state}: {emergency.number}
                        </button>
                      ))}
                    </div>
                  </div>

                  {user ? (
                    <div className="px-4 py-2 border-t border-gray-200 dark:border-dark-border-subtle">
                      <div className="flex flex-col space-y-2">
                        {needsProfileCompletion && (
                          <Link
                            to="/complete-profile"
                            onClick={() => setIsMenuOpen(false)}
                            className="flex items-center space-x-2 text-orange-600 dark:text-dark-interactive-primary hover:text-orange-700 dark:hover:text-dark-interactive-primaryHover transition-colors"
                          >
                            <User className="h-5 w-5" />
                            <span>Complete Profile</span>
                            <div className="w-2 h-2 bg-orange-500 dark:bg-dark-interactive-primary rounded-full animate-pulse ml-2"></div>
                          </Link>
                        )}
                        <Link
                          to="/profile"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center space-x-2 text-gray-700 dark:text-dark-text-secondary hover:text-orange-600 dark:hover:text-dark-interactive-primary transition-colors"
                        >
                          <User className="h-5 w-5" />
                          <span>{profile?.name || user.email?.split('@')[0] || 'User'}</span>
                        </Link>
                        <button
                          onClick={() => {
                            handleLogout();
                            setIsMenuOpen(false);
                          }}
                          disabled={isLoggingOut}
                          className="flex items-center space-x-2 text-red-600 dark:text-dark-status-error hover:text-red-700 dark:hover:text-dark-status-error/90 transition-colors disabled:opacity-50"
                        >
                          {isLoggingOut ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red-600 dark:border-dark-status-error"></div>
                              <span>Signing out...</span>
                            </>
                          ) : (
                            <>
                              <LogOut className="h-5 w-5" />
                              <span>Logout</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <Link
                      to="/auth"
                      className="bg-gradient-to-r from-orange-500 to-orange-600 dark:from-dark-interactive-primary dark:to-dark-interactive-primary text-white px-4 py-2 rounded-lg font-medium transition-colors mx-4 text-center"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Sign In
                    </Link>
                  )}
                </nav>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Click outside to close dropdowns */}
        {(isEmergencyOpen || isUserMenuOpen) && (
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setIsEmergencyOpen(false);
              setIsUserMenuOpen(false);
            }}
          />
        )}
      </motion.header>

      {/* Requests Feed Sidebar */}
      <RequestsFeedSidebar 
        isOpen={isRequestsFeedOpen} 
        onClose={() => setIsRequestsFeedOpen(false)} 
      />

      {/* Donation Modal */}
      <AnimatePresence>
        {isDonateModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-md w-full p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <Heart className="h-6 w-6 text-green-600 dark:text-dark-status-success" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text-primary">Make a Donation</h2>
                </div>
                <button
                  onClick={() => setIsDonateModalOpen(false)}
                  className="text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text-secondary transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                    Donation Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-dark-text-muted">₹</span>
                    <input
                      type="number"
                      value={donationAmount}
                      onChange={(e) => setDonationAmount(e.target.value)}
                      className="w-full pl-8 pr-4 py-3 border border-gray-300 dark:border-dark-border-subtle rounded-lg focus:ring-2 focus:ring-green-500 dark:focus:ring-dark-status-success focus:border-transparent bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text-primary"
                      placeholder="Enter any amount"
                      min="10"
                    />
                  </div>
                  <p className="text-sm text-gray-500 dark:text-dark-text-muted mt-1">Minimum donation: ₹10</p>
                </div>

                {/* Quick Amount Buttons */}
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">Quick amounts:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[100, 500, 1000].map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setDonationAmount(amount.toString())}
                        className="py-2 px-3 border border-gray-300 dark:border-dark-border-subtle rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-dark-bg-highlight transition-colors text-gray-700 dark:text-dark-text-secondary"
                      >
                        ₹{amount}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-green-50 dark:bg-dark-status-success/10 p-4 rounded-lg">
                  <p className="text-sm text-green-800 dark:text-dark-status-success">
                    Your donation helps us maintain our platform and support emergency response capabilities across India.
                  </p>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setIsDonateModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-dark-border-subtle text-gray-700 dark:text-dark-text-secondary rounded-lg hover:bg-gray-50 dark:hover:bg-dark-bg-highlight transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDonate}
                    className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 dark:from-dark-status-success dark:to-dark-status-success dark:hover:from-dark-status-success/90 dark:hover:to-dark-status-success/90 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2"
                  >
                    <Heart className="h-4 w-4" />
                    <span>Donate</span>
                  </button>
                </div>

                <p className="text-xs text-gray-500 dark:text-dark-text-muted text-center">
                  🔒 Secure payment powered by Razorpay. Tax-deductible under 80G.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;