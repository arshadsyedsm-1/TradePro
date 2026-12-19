
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart2,
  Bell,
  Book,
  Globe,
  Menu,
  PieChart,
  Shield,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";

const Animatedsection = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6 }}
    >
      {children}
    </motion.section>
  );
};

const FeatureBox = ({
  icon,
  title,
  description,
  delay,
}: any) => {
  const [ishovered, setishovered] = useState(false);

  return (
    <motion.div
      whileHover={{
        scale: 1.05,
        boxShadow: "0 10px 40px rgba(59,130,246,0.3)",
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      onHoverStart={() => setishovered(true)}
      onHoverEnd={() => setishovered(false)}
      className="bg-gray-800 p-6 rounded-xl shadow-lg flex flex-col items-center text-center h-full relative overflow-hidden"
    >
      <motion.div
        animate={{
          scale: ishovered ? 1.2 : 1,
          rotate: ishovered ? 360 : 0,
        }}
        transition={{ duration: 0.3 }}
        className="text-blue-500 mb-4 relative z-10"
      >
        {icon}
      </motion.div>

      <h3 className="text-xl font-semibold mb-2 text-white relative z-10">
        {title}
      </h3>

      <p className="text-gray-300 mb-4 flex-grow relative z-10">
        {description}
      </p>

      <a
        href="#learn"
        className="mt-auto text-blue-500 flex items-center text-sm font-medium relative z-10"
      >
        Learn More <ArrowRight className="ml-1" size={16} />
      </a>

      <motion.div
        className="absolute inset-0 bg-blue-600 opacity-0"
        animate={{ opacity: ishovered ? 0.1 : 0 }}
        transition={{ duration: 0.3 }}
      />
    </motion.div>
  );
};

export default function Home() {
  const router = useRouter();

  const [ismenuopen, setismenuopen] = useState(false);

  const tradingFeatures = [
    {
      icon: <Globe size={32} />,
      title: "Global Markets",
      description:
        "Access a wide range of international markets and trade various assets from a single platform.",
    },
    {
      icon: <Zap size={32} />,
      title: "Real-time Data",
      description:
        "Stay informed with lightning-fast, real-time market data and instant trade execution.",
    },
    {
      icon: <Shield size={32} />,
      title: "Secure Trading",
      description:
        "Trade with confidence using our advanced encryption and multi-factor authentication systems.",
    },
    {
      icon: <PieChart size={32} />,
      title: "Portfolio Analysis",
      description:
        "Gain insights into your portfolio performance with comprehensive analysis tools and reports.",
    },
    {
      icon: <Bell size={32} />,
      title: "Price Alerts",
      description:
        "Never miss a trading opportunity with customizable price alerts and notifications.",
    },
    {
      icon: <Book size={32} />,
      title: "Trading Education",
      description:
        "Enhance your trading skills with our extensive library of educational resources and webinars.",
    },
  ];

  const navigationItems = [
    { name: "Markets", href: "#markets" },
    { name: "Trading", href: "#trading" },
    { name: "Analysis", href: "#analysis" },
    { name: "Learn", href: "#learn" },
  ];

  const openDashboard = () => {
    setismenuopen(false);
    router.push("/dashboard");
  };

  const openSignup = () => {
    setismenuopen(false);
    router.push("/signup");
  };

  return (
    <div className="bg-gray-900 min-h-screen font-sans text-white scroll-smooth">

      {/* HEADER */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center relative z-20">

        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="text-3xl font-bold text-blue-500 cursor-pointer"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          TradePro
        </motion.div>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden md:block">
          <ul className="flex space-x-6">
            {navigationItems.map((item, index) => (
              <motion.li
                key={item.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.1,
                }}
              >
                <a
                  href={item.href}
                  className="text-gray-300 hover:text-blue-500 transition-colors duration-300"
                >
                  {item.name}
                </a>
              </motion.li>
            ))}
          </ul>
        </nav>

        {/* DESKTOP START TRADING */}
        <motion.button
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="hidden md:block bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
          onClick={openDashboard}
        >
          Start Trading
        </motion.button>

        {/* MOBILE MENU BUTTON */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="md:hidden text-white"
          onClick={() => setismenuopen(!ismenuopen)}
          aria-label="Toggle navigation menu"
        >
          {ismenuopen ? <X size={24} /> : <Menu size={24} />}
        </motion.button>
      </header>

      {/* MOBILE NAVIGATION */}
      {ismenuopen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.4 }}
          className="md:hidden bg-gray-800 px-4 py-4 relative z-20"
        >
          <ul className="space-y-3">
            {navigationItems.map((item, index) => (
              <motion.li
                key={item.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.1,
                }}
              >
                <a
                  href={item.href}
                  onClick={() => setismenuopen(false)}
                  className="block text-gray-300 hover:text-blue-500 transition-colors py-2"
                >
                  {item.name}
                </a>
              </motion.li>
            ))}

            <motion.li
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <button
                onClick={openDashboard}
                className="w-full bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Start Trading
              </button>
            </motion.li>
          </ul>
        </motion.div>
      )}

      <main className="container mx-auto px-4">

        {/* HERO SECTION */}
        <Animatedsection>
          <div className="text-center py-20">

            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-5xl md:text-6xl font-bold mb-6"
            >
              Trade Smarter, Not Harder
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-xl md:text-2xl text-gray-400 mb-12"
            >
              Access global markets with real-time data and advanced training
              tools.
            </motion.p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              onClick={openSignup}
              className="bg-blue-600 text-white px-8 py-4 rounded-md text-xl hover:bg-blue-700 transition-colors flex items-center mx-auto"
            >
              Open Free Account <ArrowRight className="ml-2" />
            </motion.button>

          </div>
        </Animatedsection>

        {/* TRADING SECTION */}
        <Animatedsection>
          <div id="trading" className="py-20 scroll-mt-20">
            <div className="grid md:grid-cols-2 gap-16 items-center">

              <div>
                <h2 className="text-4xl font-bold mb-8">
                  Advanced Trading Tools
                </h2>

                <ul className="space-y-6">
                  {[
                    "Real-time market data",
                    "Advanced charting",
                    "Risk management tools",
                  ].map((item, index) => (
                    <motion.li
                      whileHover={{
                        scale: 1.05,
                        color: "#3B82F6",
                      }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.6,
                        delay: index * 0.1,
                      }}
                      key={index}
                      className="flex items-center text-gray-300 text-xl"
                    >
                      <BarChart2
                        className="mr-4 text-blue-500"
                        size={28}
                      />
                      {item}
                    </motion.li>
                  ))}
                </ul>
              </div>

              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="bg-gray-800 p-8 rounded-2xl shadow-2xl transform hover:scale-105 transition-transform duration-300 relative overflow-hidden group"
              >
                <img
                  className="w-full rounded-xl"
                  src="https://i.ibb.co/C1jWyk9/1.jpg"
                  alt="Trading platform screenshot"
                />

                <motion.div
                  whileHover={{ opacity: 0.2 }}
                  className="absolute inset-0 bg-blue-600 opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                />
              </motion.div>

            </div>
          </div>
        </Animatedsection>

        {/* MARKETS SECTION */}
        <Animatedsection>
          <div id="markets" className="py-20 scroll-mt-20">
            <div className="grid md:grid-cols-2 gap-16 items-center">

              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="bg-gray-800 p-8 rounded-2xl shadow-2xl transform hover:scale-105 transition-transform duration-300 relative overflow-hidden group"
              >
                <img
                  src="https://i.ibb.co/0K3ZTzt/2.jpg"
                  alt="Market analysis feature"
                  className="w-full rounded-xl"
                />

                <motion.div
                  className="absolute inset-0 bg-blue-600 opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                  whileHover={{ opacity: 0.2 }}
                />
              </motion.div>

              <div>
                <h2 className="text-4xl font-bold mb-8">
                  Market Analysis at Your Fingertips
                </h2>

                <p className="text-gray-300 text-xl mb-8">
                  Get in-depth market analysis and make informed trading
                  decisions.
                </p>

                <motion.div
                  id="analysis"
                  className="flex items-center bg-gray-800 p-6 rounded-xl relative overflow-hidden group scroll-mt-20"
                  whileHover={{ scale: 1.05 }}
                >
                  <TrendingUp
                    className="text-blue-500 mr-6 relative z-10"
                    size={48}
                  />

                  <div className="relative z-10">
                    <div className="text-5xl font-bold text-blue-500">
                      500+
                    </div>

                    <p className="text-gray-300 text-xl">
                      Global markets available for trading
                    </p>
                  </div>

                  <motion.div
                    className="absolute inset-0 bg-blue-600 opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                    whileHover={{ opacity: 0.2 }}
                  />
                </motion.div>
              </div>

            </div>
          </div>
        </Animatedsection>

        {/* LEARN SECTION */}
        <Animatedsection>
          <div id="learn" className="bg-gray-900 py-20 scroll-mt-20">
            <div className="container mx-auto px-4">

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center mb-12"
              >
                <h2 className="text-4xl font-bold text-white mb-4">
                  Why Choose TradePro?
                </h2>

                <p className="text-xl text-gray-300">
                  Experience the advantage of professional-grade trading tools
                  and resources.
                </p>
              </motion.div>

              <div className="grid md:grid-cols-3 gap-8">
                {tradingFeatures.map((feature, index) => (
                  <FeatureBox
                    key={index}
                    icon={feature.icon}
                    title={feature.title}
                    description={feature.description}
                    delay={index * 0.1}
                  />
                ))}
              </div>

            </div>
          </div>
        </Animatedsection>

        {/* FINAL CTA SECTION */}
        <Animatedsection>
          <div className="bg-blue-600 rounded-2xl p-12 text-center py-12 relative overflow-hidden group">

            <motion.div
              className="absolute inset-0 bg-blue-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              whileHover={{ opacity: 1 }}
            />

            <h2 className="text-4xl font-bold mb-6 relative z-10">
              Ready to Start Trading?
            </h2>

            <p className="text-xl mb-8 relative z-10">
              Join thousands of traders and start your journey to financial
              success.
            </p>

            <motion.button
              onClick={openSignup}
              className="bg-white text-blue-600 px-8 py-4 rounded-md text-xl font-bold hover:bg-gray-100 transition-colors relative z-10"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Create Free Account
            </motion.button>

          </div>
        </Animatedsection>

      </main>
    </div>
  );
}
