import React, { useEffect, useState, Suspense } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  Shield,
  Users,
  Clock,
  MapPin,
  Phone,
  Stethoscope,
  Home,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  Star,
  Quote,
} from "lucide-react";
import { motion } from "framer-motion";
import Header from "../components/Header";
import AnimatedText from "../components/AnimatedText";
import AnimatedSunLogo from "../components/AnimatedSunLogo";
import BackgroundElements from "../components/BackgroundElements";
import {
  LazyInteractiveMap,
  LazyVolunteerDonation,
  MapLoadingFallback,
  ComponentLoadingFallback,
} from "../components/LazyComponents";

const LandingPage: React.FC = () => {
  const [activeHelpers, setActiveHelpers] = useState(1247);
  const [completedRequests, setCompletedRequests] = useState(8934);

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setActiveHelpers((prev) => prev + Math.floor(Math.random() * 3));
      }
      if (Math.random() > 0.8) {
        setCompletedRequests((prev) => prev + 1);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const categories = [
    {
      id: "emergency",
      icon: AlertTriangle,
      title: "Emergency",
      description: "Immediate assistance needed",
      color: "bg-gradient-to-br from-red-500 to-red-600",
      urgency: "Critical",
    },
    {
      id: "medical",
      icon: Stethoscope,
      title: "Medical",
      description: "Health-related support",
      color: "bg-gradient-to-br from-blue-500 to-blue-600",
      urgency: "High",
    },
    {
      id: "disaster",
      icon: Shield,
      title: "Disaster",
      description: "Natural disaster relief",
      color: "bg-gradient-to-br from-orange-500 to-orange-600",
      urgency: "High",
    },
    {
      id: "community",
      icon: Home,
      title: "Community",
      description: "Local community needs",
      color: "bg-gradient-to-br from-green-500 to-green-600",
      urgency: "Medium",
    },
  ];

  const steps = [
    {
      number: 1,
      title: "Request Help",
      description: "Describe your situation and location",
    },
    {
      number: 2,
      title: "Get Matched",
      description: "Connect with nearby helpers instantly",
    },
    {
      number: 3,
      title: "Receive Support",
      description: "Get the assistance you need quickly",
    },
  ];

  const testimonials = [
    {
      name: "Priya Sharma",
      role: "Community Member",
      content:
        "Ray of Hope connected me with help during a medical emergency in Mumbai. The response was incredibly fast!",
      rating: 5,
    },
    {
      name: "Rajesh Kumar",
      role: "Volunteer Helper",
      content:
        "Being able to help my neighbors through this platform gives me such purpose. It's beautifully designed and easy to use.",
      rating: 5,
    },
    {
      name: "Anita Patel",
      role: "Single Mother",
      content:
        "When I needed urgent childcare help in Delhi, the community responded within minutes. This app is a lifesaver.",
      rating: 5,
    },
  ];

  // Inspirational quotes about helping others
  const inspirationalQuotes = [
    {
      quote:
        "The best way to find yourself is to lose yourself in the service of others.",
      author: "Mahatma Gandhi",
      context: "Father of the Nation",
    },
    {
      quote:
        "We make a living by what we get, but we make a life by what we give.",
      author: "Winston Churchill",
      context: "Former British Prime Minister",
    },
    {
      quote: "No one has ever become poor by giving.",
      author: "Anne Frank",
      context: "Holocaust Victim & Diarist",
    },
    {
      quote:
        "The meaning of life is to find your gift. The purpose of life is to give it away.",
      author: "Pablo Picasso",
      context: "Renowned Artist",
    },
    {
      quote: "We rise by lifting others.",
      author: "Robert Ingersoll",
      context: "American Lawyer & Orator",
    },
    {
      quote:
        "Kindness is a language which the deaf can hear and the blind can see.",
      author: "Mark Twain",
      context: "American Writer",
    },
  ];

  return (
    <div className="min-h-screen relative">
      {/* Beautiful Background Elements */}
      <BackgroundElements variant="hero" />

      {/* Header */}
      <Header transparent />

      {/* Hero Section */}
      <section className="relative pt-24 pb-16 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
          <div className="text-center">
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: "backOut" }}
              className="mb-8"
            >
              <AnimatedSunLogo size="xl" className="mx-auto" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="mb-6"
            >
              <h1
                className="text-5xl md:text-7xl font-bold mb-4"
                style={{
                  background:
                    "linear-gradient(135deg, #f59e0b 0%, #d97706 25%, #fbbf24 50%, #f59e0b 75%, #d97706 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  textShadow: "0 4px 8px rgba(0,0,0,0.1)",
                  filter: "drop-shadow(0 2px 4px rgba(251, 191, 36, 0.3))",
                }}
              >
                Ray of Hope
              </h1>
              <motion.p
                animate={{
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="text-xl md:text-2xl text-gray-700 dark:text-white font-medium"
              >
                <motion.span
                  animate={{
                    opacity: [0.7, 1, 0.7],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  India's Community Support Network
                </motion.span>
              </motion.p>
            </motion.div>

            <AnimatedText
              text="Connect with helpers in your community during emergencies and times of need. Fast, secure, and always available across India."
              className="text-xl md:text-2xl mb-8 text-gray-600 dark:text-white max-w-4xl mx-auto leading-relaxed"
              animationType="fadeUp"
              delay={0.6}
            />

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12"
            >
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  to="/request-help"
                  className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 shadow-lg hover:shadow-xl flex items-center space-x-2 min-w-[200px] justify-center backdrop-blur-sm"
                >
                  <Heart className="h-6 w-6" />
                  <span>Request Help Now</span>
                </Link>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  to="/auth"
                  className="border-2 border-orange-500 text-orange-600 hover:bg-orange-500 hover:text-white px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 flex items-center space-x-2 min-w-[200px] justify-center backdrop-blur-sm bg-white/80 dark:bg-dark-bg-secondary/80"
                >
                  <Users className="h-6 w-6" />
                  <span>Become a Helper</span>
                </Link>
              </motion.div>
            </motion.div>

            {/* <div className="fixed top-24 right-4 z-40 bg-white dark:bg-gray-900 rounded-full p-2 shadow-lg border border-gray-200 dark:border-gray-700">
              <img
                src="/badge_black.png"
                alt="Powered by Bolt"
                className="h-16 w-16 dark:hidden"
              />
              <img
                src="/badge_white.png"
                alt="Powered by Bolt"
                className="h-16 w-16 hidden dark:block"
              />
            </div> */}

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.6 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto"
            >
              {[
                {
                  value: activeHelpers.toLocaleString(),
                  label: "Active Helpers",
                },
                {
                  value: completedRequests.toLocaleString(),
                  label: "Requests Completed",
                },
                { value: "<3", label: "Avg Response (min)" },
                { value: "24/7", label: "Always Available" },
              ].map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.4 + index * 0.1, duration: 0.5 }}
                  className="text-center bg-white/90 dark:bg-dark-bg-secondary/90 backdrop-blur-sm rounded-2xl p-4 shadow-lg border border-orange-100 dark:border-dark-border-subtle"
                >
                  <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-orange-600 to-yellow-600 bg-clip-text text-transparent">
                    {stat.value}
                  </div>
                  <div className="text-gray-600 dark:text-white font-medium">
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Inspirational Quotes Section */}
      <section className="py-16 bg-gradient-to-r from-orange-600 to-yellow-600 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute inset-0">
          <svg className="w-full h-full opacity-15" viewBox="0 0 1000 1000">
            <defs>
              <pattern
                id="quotePattern"
                x="0"
                y="0"
                width="100"
                height="100"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="50" cy="50" r="2" fill="white" opacity="0.4" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#quotePattern)" />
          </svg>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
          <div className="text-center mb-12">
            <AnimatedText
              text="Words That Inspire Action"
              className="text-3xl md:text-4xl font-bold mb-4 text-white"
              animationType="fadeUp"
            />
            <AnimatedText
              text="Timeless wisdom from great minds about the power of helping others"
              className="text-xl text-orange-100"
              animationType="fadeUp"
              delay={0.2}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {inspirationalQuotes.map((quote, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.2, duration: 0.6 }}
                whileHover={{ y: -5 }}
                className="bg-white/15 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
              >
                <Quote className="h-8 w-8 text-yellow-300 mb-4" />
                <blockquote className="text-lg italic mb-4 text-white leading-relaxed">
                  "{quote.quote}"
                </blockquote>
                <div className="border-t border-white/20 pt-4">
                  <div className="font-semibold text-yellow-200">
                    {quote.author}
                  </div>
                  <div className="text-orange-200 text-sm">{quote.context}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Map Section */}
      <section className="py-16 relative">
        <BackgroundElements variant="default" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <AnimatedText
              text="Live Community Activity Across India"
              className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4"
              animationType="fadeUp"
            />
            <AnimatedText
              text="See real-time help requests and available helpers in your area"
              className="text-xl text-gray-600 dark:text-white max-w-3xl mx-auto"
              animationType="fadeUp"
              delay={0.2}
            />
          </div>

          <Suspense fallback={<MapLoadingFallback />}>
            <LazyInteractiveMap height="500px" showSearch={true} />
          </Suspense>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-50/90 via-blue-50/70 to-orange-50/80 dark:from-dark-bg-primary/90 dark:via-dark-bg-primary/70 dark:to-dark-bg-primary/80"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <AnimatedText
              text="Get Help When You Need It Most"
              className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4"
              animationType="fadeUp"
            />
            <AnimatedText
              text="Our platform covers all types of community assistance, from emergency situations to everyday needs across India."
              className="text-xl text-gray-600 dark:text-white max-w-3xl mx-auto"
              animationType="fadeUp"
              delay={0.2}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category, index) => {
              const Icon = category.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.6 }}
                  whileHover={{
                    y: -10,
                    transition: { duration: 0.2 },
                  }}
                  className="bg-white/95 dark:bg-dark-bg-secondary/95 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-dark-border-subtle group cursor-pointer"
                >
                  <Link to={`/category/${category.id}`} className="block">
                    <motion.div
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className={`${category.color} w-16 h-16 rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:shadow-xl transition-shadow`}
                    >
                      <Icon className="h-8 w-8 text-white" />
                    </motion.div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-orange-600 dark:group-hover:text-dark-interactive-primary transition-colors">
                      {category.title}
                    </h3>
                    <p className="text-gray-600 dark:text-white mb-3">
                      {category.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                          category.urgency === "Critical"
                            ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-white"
                            : category.urgency === "High"
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-white"
                            : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-white"
                        }`}
                      >
                        {category.urgency} Priority
                      </span>
                      <ArrowRight className="h-5 w-5 text-gray-400 dark:text-white group-hover:text-orange-600 dark:group-hover:text-dark-interactive-primary transition-colors" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/70 via-purple-50/50 to-orange-50/70 dark:from-dark-bg-primary/70 dark:via-dark-bg-primary/50 dark:to-dark-bg-primary/70"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <AnimatedText
              text="Help in 3 Simple Steps"
              className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4"
              animationType="fadeUp"
            />
            <AnimatedText
              text="Getting assistance has never been easier or faster"
              className="text-xl text-gray-600 dark:text-white"
              animationType="fadeUp"
              delay={0.2}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.2, duration: 0.6 }}
                className="text-center"
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  className="bg-gradient-to-br from-orange-500 to-yellow-500 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4 shadow-lg"
                >
                  {step.number}
                </motion.div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600 dark:text-white">
                  {step.description}
                </p>
                {index < steps.length - 1 && (
                  <motion.div
                    animate={{ x: [0, 10, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="hidden md:block mt-6"
                  >
                    <ArrowRight className="h-6 w-6 text-gray-400 dark:text-white mx-auto" />
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency Features */}
      <section className="py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-50/80 via-yellow-50/60 to-red-50/70 dark:from-dark-bg-primary/80 dark:via-dark-bg-primary/60 dark:to-dark-bg-primary/70"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <AnimatedText
                text="Built for India's Emergencies"
                className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6"
                animationType="fadeUp"
              />
              <div className="space-y-6">
                {[
                  {
                    icon: Clock,
                    title: "Lightning Fast Response",
                    description:
                      "Average response time under 3 minutes for emergency requests across India",
                  },
                  {
                    icon: MapPin,
                    title: "Location-Based Matching",
                    description:
                      "Automatically connects you with the nearest available helpers in your city",
                  },
                  {
                    icon: Shield,
                    title: "Verified Helpers",
                    description:
                      "All helpers go through identity verification and background checks",
                  },
                  {
                    icon: Phone,
                    title: "Integrated Emergency Services",
                    description:
                      "Direct connection to India's unified emergency number 112 and state services",
                  },
                ].map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1, duration: 0.6 }}
                    className="flex items-start space-x-4"
                  >
                    <div className="bg-gradient-to-br from-orange-100 to-yellow-100 dark:from-dark-interactive-primary/30 dark:to-dark-interactive-primary/20 p-3 rounded-lg">
                      <feature.icon className="h-6 w-6 text-orange-600 dark:text-dark-interactive-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {feature.title}
                      </h3>
                      <p className="text-gray-600 dark:text-white">
                        {feature.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="bg-gradient-to-br from-orange-50/95 to-yellow-50/95 dark:from-dark-bg-secondary/95 dark:to-dark-bg-secondary/95 p-8 rounded-2xl backdrop-blur-sm border border-orange-100 dark:border-dark-border-subtle shadow-lg"
            >
              <div className="text-center">
                <motion.div
                  animate={{
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, -5, 0],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="mb-6"
                >
                  <AnimatedSunLogo size="lg" className="mx-auto" />
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  Always Here for India
                </h3>
                <p className="text-gray-700 dark:text-white mb-6">
                  Our community of verified helpers is available 24/7 to provide
                  assistance when you need it most, from Kashmir to Kanyakumari.
                </p>
                <div className="bg-white/95 dark:bg-dark-bg-tertiary/95 backdrop-blur-sm p-4 rounded-lg shadow-sm border border-orange-100 dark:border-dark-border-subtle">
                  <div className="flex items-center justify-center space-x-2 text-green-600 dark:text-dark-status-success">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">99.9% Uptime Guarantee</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Volunteer Donation Section */}
      <Suspense fallback={<ComponentLoadingFallback />}>
        <LazyVolunteerDonation />
      </Suspense>

      {/* Testimonials */}
      <section className="py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/70 via-purple-50/50 to-pink-50/60 dark:from-dark-bg-primary/70 dark:via-dark-bg-primary/50 dark:to-dark-bg-primary/60"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <AnimatedText
              text="Stories of Hope from India"
              className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4"
              animationType="fadeUp"
            />
            <AnimatedText
              text="Real experiences from our community members across the country"
              className="text-xl text-gray-600 dark:text-white"
              animationType="fadeUp"
              delay={0.2}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.2, duration: 0.6 }}
                whileHover={{ y: -5 }}
                className="bg-white/95 dark:bg-dark-bg-secondary/95 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-100 dark:border-dark-border-subtle"
              >
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        delay: index * 0.2 + i * 0.1,
                        duration: 0.3,
                      }}
                    >
                      <Star className="h-5 w-5 text-yellow-400 fill-current" />
                    </motion.div>
                  ))}
                </div>
                <p className="text-gray-700 dark:text-white mb-4 italic">
                  "{testimonial.content}"
                </p>
                <div>
                  <div className="font-semibold text-gray-900 dark:text-white">
                    {testimonial.name}
                  </div>
                  <div className="text-gray-600 dark:text-white text-sm">
                    {testimonial.role}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-orange-600 to-yellow-600 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute inset-0">
          <svg className="w-full h-full opacity-15" viewBox="0 0 1000 1000">
            <defs>
              <radialGradient id="ctaPattern" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="white" stopOpacity="0.4" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
            </defs>
            {Array.from({ length: 20 }).map((_, i) => (
              <circle
                key={i}
                cx={Math.random() * 1000}
                cy={Math.random() * 1000}
                r={Math.random() * 50 + 10}
                fill="url(#ctaPattern)"
              />
            ))}
          </svg>
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center z-10">
          <AnimatedText
            text="Ready to Make a Difference in India?"
            className="text-3xl md:text-4xl font-bold mb-6"
            animationType="fadeUp"
          />
          <AnimatedText
            text="Join thousands of community members who are making their neighborhoods safer and more connected across India."
            className="text-xl mb-8 text-orange-100"
            animationType="fadeUp"
            delay={0.2}
          />
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/request-help"
                className="bg-white text-orange-600 px-8 py-4 rounded-xl font-bold text-lg hover:bg-gray-100 transition-all duration-300 shadow-lg hover:shadow-xl backdrop-blur-sm"
              >
                Get Help Now
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/auth"
                className="border-2 border-white text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white hover:text-orange-600 transition-all duration-300 backdrop-blur-sm"
              >
                Start Helping Others
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 relative">
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" viewBox="0 0 1000 1000">
            <defs>
              <pattern
                id="footerPattern"
                x="0"
                y="0"
                width="50"
                height="50"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="25" cy="25" r="1" fill="white" opacity="0.8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#footerPattern)" />
          </svg>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <AnimatedSunLogo size="md" />
                <span className="text-xl font-bold">Ray of Hope</span>
              </div>
              <p className="text-gray-400">
                Connecting communities across India in times of need, one
                helping hand at a time.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4 text-white">Quick Links</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <Link
                    to="/dashboard"
                    className="hover:text-white transition-colors"
                  >
                    Help Feed
                  </Link>
                </li>
                <li>
                  <Link
                    to="/request-help"
                    className="hover:text-white transition-colors"
                  >
                    Request Help
                  </Link>
                </li>
                <li>
                  <Link
                    to="/auth"
                    className="hover:text-white transition-colors"
                  >
                    Sign Up
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4 text-white">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Help Center
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Safety Guidelines
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4 text-white">Emergency</h3>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => (window.location.href = "tel:112")}
                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 shadow-lg"
              >
                <Phone className="h-4 w-4" />
                <span>Call 112</span>
              </motion.button>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>
              &copy; 2025 Ray of Hope. All rights reserved. Built with ❤️ for
              communities across India.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
