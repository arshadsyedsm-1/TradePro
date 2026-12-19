
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

const INITIAL_BALANCE = 100000;

export const initializePortfolio = async (userId: string) => {
  const portfolioRef = doc(
    db,
    "users",
    userId,
    "portfolio",
    "summary"
  );

  const portfolioSnapshot = await getDoc(portfolioRef);

  // Create the portfolio only if it does not already exist.
  if (!portfolioSnapshot.exists()) {
    await setDoc(portfolioRef, {
      initialBalance: INITIAL_BALANCE,
      cashBalance: INITIAL_BALANCE,
      investedAmount: 0,
      totalValue: INITIAL_BALANCE,
      realizedProfitLoss: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
};
