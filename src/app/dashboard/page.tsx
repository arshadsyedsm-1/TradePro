
"use client";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import {
  Search,
  Bell,
  ShoppingCart,
  User,
  TrendingUp,
  Plus,
  ChevronRight,
  BarChart2,
  PieChart,
  DollarSign,
  Activity,
  Menu,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Globe,
  BookOpen,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

// HEADER
const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const router = useRouter();

  const stocks = [
    "Reliance",
    "Tata Motors",
    "Suzlon Energy",
    "Zomato",
    "TCS",
    "HDFC",
    "ICICI",
    "Airtel",
    "Infosys",
  ];

  const filteredStocks = stocks.filter((stock) =>
    stock.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const notifications = [
    {
      id: 1,
      title: "Welcome to TradePro!",
      message: "Explore virtual trading and practice with simulated funds.",
    },
    {
      id: 2,
      title: "Market data reminder",
      message: "Dashboard prices are simulated, not live market quotes.",
    },
    {
      id: 3,
      title: "Trading workspace",
      message: "Explore your portfolio, charts and technical indicators.",
    },
  ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to log out. Please try again.");
    }
  };

  const openStock = (stock: string) => {
    setSearchQuery("");
    setShowSearchResults(false);
    router.push(`/dashboard/${encodeURIComponent(stock)}`);
  };

  const mobileNavigate = (path: string) => {
    setIsMenuOpen(false);
    router.push(path);
  };

  return (
    <motion.header
      {...fadeInUp}
      className="relative z-40 flex justify-between items-center p-4 bg-gray-900 text-white border-b border-gray-800"
    >
      <div className="flex items-center space-x-8">
        <motion.span
          onClick={() => router.push("/dashboard")}
          className="text-2xl font-bold text-blue-500 cursor-pointer"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          TradePro
        </motion.span>

        <nav className="hidden md:block">
          <ul className="flex space-x-4">
            <li>
              <button
                onClick={() => router.push("/dashboard")}
                className="text-blue-500 font-semibold flex items-center"
              >
                <Zap className="mr-1" size={16} />
                Dashboard
              </button>
            </li>

            <li>
              <button
                onClick={() => router.push("/dashboard/multi-asset")}
                className="text-gray-300 hover:text-blue-500 transition-colors flex items-center"
              >
                <Globe className="mr-1" size={16} />
                Markets
              </button>
            </li>

            <li>
              <button
                onClick={() => router.push("/dashboard/analytics")}
                className="text-gray-300 hover:text-blue-500 transition-colors flex items-center"
              >
                <BookOpen className="mr-1" size={16} />
                Analytics
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <div className="hidden md:flex items-center space-x-4">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && filteredStocks.length > 0) {
                openStock(filteredStocks[0]);
              }
              if (e.key === "Escape") {
                setShowSearchResults(false);
              }
            }}
            placeholder="Search stocks..."
            className="w-full pl-10 pr-4 py-2 bg-gray-800 rounded-full text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {showSearchResults && searchQuery.trim() !== "" && (
            <div className="absolute top-full left-0 mt-2 w-full bg-gray-800 border border-gray-700 rounded-xl shadow-xl overflow-hidden">
              {filteredStocks.length > 0 ? (
                filteredStocks.map((stock) => (
                  <button
                    key={stock}
                    onClick={() => openStock(stock)}
                    className="w-full text-left px-4 py-3 text-sm text-gray-200 hover:bg-gray-700 hover:text-blue-400 transition-colors"
                  >
                    <Search size={14} className="inline mr-2" />
                    {stock}
                  </button>
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-gray-400">
                  No matching stocks found.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowSearchResults(false);
            }}
            aria-label="Notifications"
            className="relative p-2 rounded-full hover:bg-gray-800 transition-colors"
          >
            <Bell className="text-gray-300 hover:text-blue-500" />

            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full min-w-4 h-4 px-1 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 top-full mt-3 w-80 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl overflow-hidden"
              >
                <div className="flex justify-between items-center p-4 border-b border-gray-700">
                  <h3 className="font-semibold text-white">
                    Notifications
                  </h3>

                  <button
                    onClick={() => setUnreadCount(0)}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Mark all read
                  </button>
                </div>

                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className="p-4 border-b border-gray-700 hover:bg-gray-700/50"
                  >
                    <div className="flex items-start gap-2">
                      <span className="w-2 h-2 mt-1.5 rounded-full bg-blue-500 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {notification.title}
                        </p>
                        <p className="text-xs text-gray-400 mt-1 leading-5">
                          {notification.message}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => {
                    setUnreadCount(0);
                    setShowNotifications(false);
                  }}
                  className="w-full p-3 text-sm text-blue-400 hover:bg-gray-700"
                >
                  Close notifications
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={() => router.push("/dashboard/holdings")}
          aria-label="Portfolio"
          title="Portfolio & Holdings"
        >
          <ShoppingCart className="text-gray-300 hover:text-blue-500 cursor-pointer" />
        </button>

        <button
          onClick={() => router.push("/dashboard/profile")}
          aria-label="My Profile"
          title="My Profile"
        >
          <User className="text-gray-300 hover:text-blue-500 cursor-pointer" />
        </button>

        <motion.button
          onClick={handleLogout}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <LogOut size={16} />
          Logout
        </motion.button>
      </div>

      <div className="md:hidden">
        <motion.button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {isMenuOpen ? <X /> : <Menu />}
        </motion.button>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "tween" }}
            className="fixed top-0 right-0 h-full w-72 bg-gray-800 p-6 z-50 shadow-2xl overflow-y-auto"
          >
            <motion.button
              onClick={() => setIsMenuOpen(false)}
              className="absolute top-4 right-4"
            >
              <X />
            </motion.button>

            <h2 className="text-white text-xl font-bold mt-8 mb-6">
              TradePro Menu
            </h2>

            <nav>
              <ul className="space-y-5">
                {[
                  { name: "Dashboard", icon: Zap, path: "/dashboard" },
                  {
                    name: "Portfolio & Holdings",
                    icon: PieChart,
                    path: "/dashboard/holdings",
                  },
                  {
                    name: "Buy Stocks",
                    icon: ShoppingCart,
                    path: "/dashboard/buy",
                  },
                  {
                    name: "Sell Stocks",
                    icon: DollarSign,
                    path: "/dashboard/sell",
                  },
                  {
                    name: "Transactions",
                    icon: Activity,
                    path: "/dashboard/transactions",
                  },
                  {
                    name: "Multi-Asset Charts",
                    icon: BarChart2,
                    path: "/dashboard/multi-asset",
                  },
                  {
                    name: "Indicators & Strategies",
                    icon: TrendingUp,
                    path: "/dashboard/indicators",
                  },
                  {
                    name: "Technical Analytics",
                    icon: PieChart,
                    path: "/dashboard/analytics",
                  },
                  {
                    name: "My Profile",
                    icon: User,
                    path: "/dashboard/profile",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <li key={item.name}>
                      <button
                        onClick={() => mobileNavigate(item.path)}
                        className="text-gray-300 hover:text-blue-400 flex items-center gap-3 w-full text-left"
                      >
                        <Icon size={18} />
                        {item.name}
                      </button>
                    </li>
                  );
                })}

                <li>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-lg"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </li>
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

// TABS
const TabSection = () => {
  const [activeTab, setActiveTab] = useState("Stocks");
  const router = useRouter();

  const tabs = [
    "Stocks",
    "Mutual Funds",
    "ETFs",
    "Options",
    "Futures",
  ];

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);

    const routes: Record<string, string> = {
      Stocks: "/dashboard",
      "Mutual Funds": "/dashboard/mutual-funds",
      ETFs: "/dashboard/products/etfs",
      Options: "/dashboard/products/fo",
      Futures: "/dashboard/products/fo",
    };

    router.push(routes[tab]);
  };

  return (
    <motion.div {...fadeInUp} className="border-b border-gray-700">
      <div className="container mx-auto px-4">
        <ul className="flex space-x-8 overflow-x-auto">
          {tabs.map((tab) => (
            <motion.li
              key={tab}
              className={`py-2 cursor-pointer whitespace-nowrap ${
                activeTab === tab
                  ? "border-b-2 border-blue-500 text-blue-500"
                  : "text-gray-300 hover:text-blue-500 transition-colors"
              }`}
              onClick={() => handleTabClick(tab)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {tab}
            </motion.li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
};

// RANDOM MARKET CHANGE
// Educational simulation only — not live market data.
const generateRandomChange = (value: number) => {
  const percentChange = Math.random() * 0.24 - 0.12;
  const change = (value * percentChange) / 100;

  return { change, percentChange };
};

// MARKET INDICES
const MarketIndices = () => {
  const router = useRouter();

  const [marketData, setMarketData] = useState([
    { name: "NIFTY50", value: 18245.32, change: 0, percentChange: 0 },
    { name: "SENSEX", value: 61002.57, change: 0, percentChange: 0 },
    { name: "BANKNIFTY", value: 43123.45, change: 0, percentChange: 0 },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMarketData((previousData) =>
        previousData.map((index) => {
          const { change, percentChange } = generateRandomChange(index.value);

          return {
            ...index,
            value: Math.max(0, index.value + change),
            change,
            percentChange,
          };
        })
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="my-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-xl font-semibold text-white">
          Market Indices
        </h2>

        <span className="text-xs font-semibold bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full">
          SIMULATED DATA
        </span>
      </div>

      <p className="text-gray-400 text-sm mb-4">
        Example starting values with simulated price movements for practice.
        These are not live market prices.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {marketData.map((index) => (
          <motion.div
            key={index.name}
            className="bg-gray-800 p-4 rounded-lg shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push(`/dashboard/${index.name}`)}
          >
            <h3 className="font-semibold text-gray-300 mb-2">
              {index.name}
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg text-white">
                {index.value.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>

              <span
                className={`text-sm flex items-center ${
                  index.change >= 0 ? "text-green-500" : "text-red-500"
                }`}
              >
                {index.change >= 0 ? (
                  <ArrowUpRight size={16} />
                ) : (
                  <ArrowDownRight size={16} />
                )}

                {index.change.toFixed(2)} (
                {index.percentChange.toFixed(3)}%)
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

// STOCK CARD
const StockCard = ({
  name,
  initialPrice,
}: {
  name: string;
  initialPrice: number;
}) => {
  const [quote, setQuote] = useState({
    price: initialPrice,
    change: 0,
    percentChange: 0,
  });

  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      setQuote((previous) => {
        const { change, percentChange } = generateRandomChange(
          previous.price
        );

        return {
          price: Math.max(0.01, previous.price + change),
          change,
          percentChange,
        };
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      className="bg-gray-800 p-4 rounded-lg shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => router.push(`/dashboard/${name}`)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-semibold text-white">{name}</h3>

        <span className="text-[10px] font-semibold bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-full">
          SIMULATED
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-lg text-white">
          {quote.price.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>

        <span
          className={`text-sm flex items-center ${
            quote.change >= 0 ? "text-green-500" : "text-red-500"
          }`}
        >
          {quote.change >= 0 ? (
            <ArrowUpRight size={16} />
          ) : (
            <ArrowDownRight size={16} />
          )}

          {quote.change.toFixed(2)} (
          {quote.percentChange.toFixed(3)}%)
        </span>
      </div>

      <p className="text-gray-500 text-xs mt-3">
        Practice price — not a live quote.
      </p>
    </motion.div>
  );
};

// MOST BOUGHT - PRACTICE STOCKS
const MostBought = () => (
  <motion.div {...fadeInUp} className="my-8">
    <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Popular Practice Stocks
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Explore these example stocks in your virtual trading account.
        </p>
      </div>

      <span className="text-xs font-semibold bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full">
        SIMULATED
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
      <StockCard name="Reliance" initialPrice={2345.6} />
      <StockCard name="Tata Motors" initialPrice={456.75} />
      <StockCard name="Suzlon Energy" initialPrice={18.45} />
      <StockCard name="Zomato" initialPrice={82.3} />
    </div>
  </motion.div>
);

// PRODUCTS AND TOOLS
const ProductsAndTools = () => {
  const router = useRouter();

  const products = [
    {
      name: "F&O",
      description: "Explore futures and options",
      icon: BarChart2,
      path: "/dashboard/products/fo",
    },
    {
      name: "IPO",
      description: "Explore IPO information",
      icon: DollarSign,
      path: "/dashboard/products/ipo",
    },
    {
      name: "ETFs",
      description: "Explore exchange-traded funds",
      icon: PieChart,
      path: "/dashboard/products/etfs",
    },
    {
      name: "FDs",
      description: "Learn about fixed deposits",
      icon: TrendingUp,
      path: "/dashboard/products/fds",
    },
    {
      name: "US Stocks",
      description: "Explore the US stock market",
      icon: Activity,
      path: "/dashboard/products/us-stocks",
    },
  ];

  return (
    <motion.div {...fadeInUp} className="my-8">
      <h2 className="text-xl font-semibold text-white mb-4">
        Products & Tools
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {products.map((product) => {
          const Icon = product.icon;

          return (
            <motion.button
              type="button"
              key={product.name}
              onClick={() => router.push(product.path)}
              className="bg-gray-800 border border-gray-700 hover:border-blue-500 p-5 rounded-xl shadow-lg text-center transition-all"
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.96 }}
            >
              <motion.div
                className="bg-blue-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
              >
                <Icon className="text-white" size={23} />
              </motion.div>

              <h3 className="text-white font-semibold">
                {product.name}
              </h3>

              <p className="text-gray-400 text-xs mt-2">
                {product.description}
              </p>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};

// TOP GAINERS
const TopGainers = () => (
  <motion.div {...fadeInUp} className="my-8">
    <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Example Price Movers
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Illustrative stock prices with random simulated movements.
        </p>
      </div>

      <span className="text-xs font-semibold bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full">
        SIMULATED DATA
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
      <StockCard name="TCS" initialPrice={845.6} />
      <StockCard name="HDFC" initialPrice={135.6} />
      <StockCard name="ICICI" initialPrice={345.6} />
      <StockCard name="Airtel" initialPrice={535.6} />
    </div>
  </motion.div>
);

// COMPANY VALUE EXAMPLES
const TopByMarketCap = () => {
  const [expandedCompany, setExpandedCompany] = useState<string | null>(null);

  const companies = [
    { name: "Reliance Industries", demoValue: 1523456.78 },
    { name: "TCS", demoValue: 1234567.89 },
    { name: "HDFC Bank", demoValue: 987654.32 },
    { name: "Infosys", demoValue: 7632.1 },
    { name: "ICICI Bank", demoValue: 5410.98 },
  ];

  return (
    <motion.div {...fadeInUp} className="py-8">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <h2 className="text-xl font-semibold text-white">
          Company Value Examples
        </h2>

        <span className="text-xs font-semibold bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full">
          DEMO VALUES
        </span>
      </div>

      <p className="text-gray-400 text-sm mb-4">
        These are illustrative example figures, not actual company market
        capitalizations or live financial data.
      </p>

      <div className="space-y-4">
        {companies.map((company) => (
          <motion.div
            key={company.name}
            className="bg-gray-800 p-4 rounded-lg shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
            onClick={() =>
              setExpandedCompany(
                expandedCompany === company.name ? null : company.name
              )
            }
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex justify-between items-center gap-3">
              <span className="text-white">{company.name}</span>

              <div className="flex items-center space-x-4">
                <span className="text-gray-300">
                  ₹{company.demoValue.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </span>

                <motion.div
                  animate={{
                    rotate: expandedCompany === company.name ? 180 : 0,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <Plus className="text-blue-500" />
                </motion.div>
              </div>
            </div>

            <AnimatePresence>
              {expandedCompany === company.name && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-4 text-gray-300"
                >
                  <p>
                    {company.name} — example company information.
                  </p>
                  <p className="text-gray-400 text-sm mt-2">
                    This figure is for educational demonstration only.
                    It is not a verified market valuation.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

// VIRTUAL PORTFOLIO
const VirtualPortfolio = () => {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setBalance(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const portfolioRef = doc(
          db,
          "users",
          user.uid,
          "portfolio",
          "summary"
        );

        const portfolioSnapshot = await getDoc(portfolioRef);

        if (portfolioSnapshot.exists()) {
          const portfolioData = portfolioSnapshot.data();
          setBalance(portfolioData.cashBalance);
        } else {
          setError("Portfolio not found.");
        }
      } catch (err) {
        console.error("Portfolio loading error:", err);
        setError("Unable to load your virtual balance.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <motion.div
      {...fadeInUp}
      className="bg-gray-800 border border-gray-700 rounded-xl p-6 my-6 shadow-lg"
    >
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-gray-400 text-sm mb-2">
            Your Virtual Cash Balance
          </p>

          {loading ? (
            <p className="text-white text-2xl">Loading...</p>
          ) : error ? (
            <p className="text-red-400 text-sm">{error}</p>
          ) : (
            <h2 className="text-3xl font-bold text-white">
              {balance?.toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 2,
              })}
            </h2>
          )}

          <p className="text-gray-500 text-xs mt-2">
            Simulated funds for educational trading practice
          </p>
        </div>

        <div className="bg-blue-600 p-4 rounded-xl">
          <DollarSign size={30} className="text-white" />
        </div>
      </div>
    </motion.div>
  );
};

// TRADING WORKSPACE
const TradingWorkspace = () => {
  const router = useRouter();

  const features = [
    {
      title: "Portfolio & Holdings",
      description: "View your investments, quantities and current values.",
      icon: PieChart,
      path: "/dashboard/holdings",
    },
    {
      title: "Buy Stocks",
      description: "Purchase shares using your virtual cash balance.",
      icon: ShoppingCart,
      path: "/dashboard/buy",
    },
    {
      title: "Sell Stocks",
      description: "Sell shares from your existing holdings.",
      icon: DollarSign,
      path: "/dashboard/sell",
    },
    {
      title: "Transaction History",
      description: "Review all your previous BUY and SELL transactions.",
      icon: Activity,
      path: "/dashboard/transactions",
    },
    {
      title: "Multi-Asset Charts",
      description: "Explore stocks, bonds and cryptocurrency charts.",
      icon: BarChart2,
      path: "/dashboard/multi-asset",
    },
    {
      title: "Pattern Recognition",
      description: "Explore candlestick patterns and explanations.",
      icon: TrendingUp,
      path: "/dashboard/pattern-recognition",
    },
    {
      title: "Indicators & Strategies",
      description: "Explore SMA, RSI, Bollinger Bands and trading signals.",
      icon: Activity,
      path: "/dashboard/indicators",
    },
    {
      title: "Technical Analytics",
      description: "Analyze market trends, volatility and indicators.",
      icon: PieChart,
      path: "/dashboard/analytics",
    },
  ];

  return (
    <motion.section {...fadeInUp} className="my-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">
          Trading Workspace
        </h2>
        <p className="text-gray-400 mt-2">
          Access all your trading tools and portfolio features from one place.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map((feature) => {
          const Icon = feature.icon;

          return (
            <motion.button
              key={feature.title}
              type="button"
              onClick={() => router.push(feature.path)}
              whileHover={{ y: -5, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="text-left bg-gray-800 border border-gray-700 hover:border-blue-500 p-5 rounded-xl shadow-lg transition-colors"
            >
              <div className="bg-blue-600/20 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                <Icon size={24} className="text-blue-400" />
              </div>

              <h3 className="text-white font-semibold text-lg mb-2">
                {feature.title}
              </h3>

              <p className="text-gray-400 text-sm leading-6">
                {feature.description}
              </p>

              <div className="flex items-center text-blue-400 text-sm mt-4">
                Open feature
                <ChevronRight size={16} className="ml-1" />
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
};

// MAIN DASHBOARD
export default function EnhancedTradeProDashboard() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/login");
      } else {
        setCheckingAuth(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        Checking authentication...
      </div>
    );
  }

  return (
    <div className="bg-gray-900 min-h-screen text-gray-300">
      <Header />

      <main className="container mx-auto px-4">
        <TabSection />

        <TradingWorkspace />

        <MarketIndices />
        <MostBought />
        <VirtualPortfolio />
        <ProductsAndTools />
        <TopGainers />
        <TopByMarketCap />
      </main>

      <footer className="border-t border-gray-800 mt-10 py-6 px-4 text-center text-gray-500 text-sm">
        TradePro – Virtual Trading & Technical Analysis Platform
        <p className="mt-2">
          Educational simulation only. Not real-money trading.
        </p>
      </footer>
    </div>
  );
}
