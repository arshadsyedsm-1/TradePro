
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  User as UserIcon,
  Mail,
  Calendar,
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Loader2,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        router.replace("/login");
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080b16] flex items-center justify-center text-white">
        <Loader2 className="animate-spin mr-2" />
        Loading profile...
      </div>
    );
  }

  if (!user) return null;

  const displayName = user.displayName || "TradePro User";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <main className="min-h-screen bg-[#080b16] text-white p-5 md:p-10">
      <div className="max-w-4xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold">
            My Profile
          </h1>
          <p className="text-gray-400 mt-2">
            Manage your TradePro account information.
          </p>
        </div>

        <section className="bg-[#111827] border border-gray-800 rounded-2xl p-6 md:p-8">

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-4xl font-bold shadow-lg">
              {initial}
            </div>

            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-bold">
                {displayName}
              </h2>

              <p className="text-gray-400 mt-1">
                TradePro Member
              </p>

              <span className="inline-flex items-center gap-1 mt-3 px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm">
                <ShieldCheck size={15} />
                Account Active
              </span>
            </div>
          </div>

          <div className="border-t border-gray-800 my-8" />

          <h3 className="text-lg font-semibold mb-5">
            Account Information
          </h3>

          <div className="space-y-5">

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <UserIcon size={20} />
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Full Name
                </p>
                <p className="font-medium">
                  {displayName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <Mail size={20} />
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Email Address
                </p>
                <p className="font-medium break-all">
                  {user.email || "No email available"}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {user.emailVerified
                    ? "Email verified"
                    : "Email not verified"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <Calendar size={20} />
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Account Created
                </p>
                <p className="font-medium">
                  {user.metadata.creationTime
                    ? new Date(user.metadata.creationTime).toLocaleDateString()
                    : "Not available"}
                </p>
              </div>
            </div>

          </div>

          <div className="border-t border-gray-800 my-8" />

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white transition disabled:opacity-50"
          >
            {loggingOut ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <LogOut size={18} />
            )}

            {loggingOut ? "Logging out..." : "Logout"}
          </button>

        </section>

        <p className="text-center text-gray-600 text-sm mt-8">
          TradePro — Your Virtual Trading Platform
        </p>

      </div>
    </main>
  );
}
