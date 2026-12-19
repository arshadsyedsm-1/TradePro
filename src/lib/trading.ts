
import {
  doc,
  runTransaction,
  collection,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

// Brokerage fee: 0.1% per transaction
const BROKERAGE_RATE = 0.001;

// Maximum simulated price per share: ₹1 crore
const MAX_STOCK_PRICE = 10_000_000;

const calculateBrokerage = (amount: number) => {
  return Math.round(amount * BROKERAGE_RATE * 100) / 100;
};

// Common validation for Buy and Sell
const validateTrade = (
  userId: string,
  symbol: string,
  quantity: number,
  price: number
) => {
  if (
    typeof userId !== "string" ||
    !userId.trim() ||
    typeof symbol !== "string" ||
    !symbol.trim()
  ) {
    throw new Error("Invalid user or stock symbol.");
  }

  if (
    !Number.isSafeInteger(quantity) ||
    quantity <= 0
  ) {
    throw new Error("Please enter a valid whole-number quantity.");
  }

  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    price > MAX_STOCK_PRICE
  ) {
    throw new Error(
      "Invalid stock price. Maximum allowed price is ₹1 crore per share."
    );
  }

  const totalAmount = quantity * price;

  if (
    !Number.isFinite(totalAmount) ||
    totalAmount > Number.MAX_SAFE_INTEGER
  ) {
    throw new Error("Transaction amount is too large.");
  }

  return {
    stockSymbol: symbol.trim().toUpperCase(),
    totalAmount,
  };
};

// BUY STOCK
export const buyStock = async (
  userId: string,
  symbol: string,
  quantity: number,
  price: number
) => {
  const { stockSymbol, totalAmount } = validateTrade(
    userId,
    symbol,
    quantity,
    price
  );

  const totalCost = totalAmount;
  const brokerageFee = calculateBrokerage(totalCost);
  const totalDebit = totalCost + brokerageFee;

  if (
    !Number.isFinite(totalDebit) ||
    totalDebit > Number.MAX_SAFE_INTEGER
  ) {
    throw new Error("Invalid total purchase amount.");
  }

  const portfolioRef = doc(
    db,
    "users",
    userId,
    "portfolio",
    "summary"
  );

  const holdingRef = doc(
    db,
    "users",
    userId,
    "holdings",
    stockSymbol
  );

  const transactionRef = doc(
    collection(db, "users", userId, "transactions")
  );

  const snapshotRef = doc(
    collection(db, "users", userId, "portfolioSnapshots")
  );

  await runTransaction(db, async (transaction) => {
    const portfolioSnap = await transaction.get(portfolioRef);
    const holdingSnap = await transaction.get(holdingRef);

    if (!portfolioSnap.exists()) {
      throw new Error("Portfolio not found.");
    }

    const portfolio = portfolioSnap.data();

    const cashBalance = Number(portfolio.cashBalance);
    const oldPortfolioInvested = Number(
      portfolio.investedAmount || 0
    );

    if (
      !Number.isFinite(cashBalance) ||
      cashBalance < 0 ||
      !Number.isFinite(oldPortfolioInvested) ||
      oldPortfolioInvested < 0
    ) {
      throw new Error("Invalid portfolio data.");
    }

    if (cashBalance < totalDebit) {
      throw new Error(
        "Insufficient virtual balance including brokerage fee."
      );
    }

    const oldHolding = holdingSnap.exists()
      ? holdingSnap.data()
      : null;

    const oldQuantity = Number(oldHolding?.quantity || 0);
    const oldInvested = Number(oldHolding?.investedAmount || 0);

    if (
      !Number.isSafeInteger(oldQuantity) ||
      oldQuantity < 0 ||
      !Number.isFinite(oldInvested) ||
      oldInvested < 0
    ) {
      throw new Error("Invalid existing holding data.");
    }

    const newQuantity = oldQuantity + quantity;
    const newInvested = oldInvested + totalDebit;

    if (
      !Number.isSafeInteger(newQuantity) ||
      !Number.isFinite(newInvested)
    ) {
      throw new Error("Purchase calculation exceeds safe limits.");
    }

    const averagePrice = newInvested / newQuantity;

    const newCashBalance = cashBalance - totalDebit;
    const newInvestedAmount =
      oldPortfolioInvested + totalDebit;

    const newTotalValue =
      newCashBalance + newInvestedAmount;

    const currentRealizedProfitLoss = Number(
      portfolio.realizedProfitLoss || 0
    );

    if (
      !Number.isFinite(newCashBalance) ||
      !Number.isFinite(newInvestedAmount) ||
      !Number.isFinite(newTotalValue) ||
      !Number.isFinite(currentRealizedProfitLoss)
    ) {
      throw new Error("Invalid portfolio calculation.");
    }

    const tradeDate = new Date();

    transaction.update(portfolioRef, {
      cashBalance: newCashBalance,
      investedAmount: newInvestedAmount,
      totalValue: newTotalValue,
      realizedProfitLoss: currentRealizedProfitLoss,
      updatedAt: tradeDate,
    });

    transaction.set(holdingRef, {
      symbol: stockSymbol,
      quantity: newQuantity,
      averagePrice,
      investedAmount: newInvested,
      updatedAt: tradeDate,
    });

    transaction.set(transactionRef, {
      type: "BUY",
      symbol: stockSymbol,
      quantity,
      price,
      totalAmount,
      brokerageFee,
      totalCost: totalDebit,
      realizedProfitLoss: 0,
      createdAt: tradeDate,
    });

    // Record historical portfolio snapshot
    transaction.set(snapshotRef, {
      eventType: "BUY",
      symbol: stockSymbol,
      quantity,
      tradePrice: price,
      cashBalance: newCashBalance,
      investedAmount: newInvestedAmount,
      realizedProfitLoss: currentRealizedProfitLoss,
      portfolioValue: newTotalValue,
      valuationType: "CASH_PLUS_COST_BASIS",
      createdAt: tradeDate,
    });
  });

  return {
    success: true,
    message: `Successfully purchased ${quantity} shares of ${stockSymbol}. Brokerage fee: ₹${brokerageFee.toFixed(2)}.`,
  };
};

// SELL STOCK
export const sellStock = async (
  userId: string,
  symbol: string,
  quantity: number,
  price: number
) => {
  const { stockSymbol, totalAmount } = validateTrade(
    userId,
    symbol,
    quantity,
    price
  );

  const brokerageFee = calculateBrokerage(totalAmount);
  const netAmount = totalAmount - brokerageFee;

  const portfolioRef = doc(
    db,
    "users",
    userId,
    "portfolio",
    "summary"
  );

  const holdingRef = doc(
    db,
    "users",
    userId,
    "holdings",
    stockSymbol
  );

  const transactionRef = doc(
    collection(db, "users", userId, "transactions")
  );

  const snapshotRef = doc(
    collection(db, "users", userId, "portfolioSnapshots")
  );

  await runTransaction(db, async (transaction) => {
    const portfolioSnap = await transaction.get(portfolioRef);
    const holdingSnap = await transaction.get(holdingRef);

    if (!portfolioSnap.exists()) {
      throw new Error("Portfolio not found.");
    }

    if (!holdingSnap.exists()) {
      throw new Error("You do not own this stock.");
    }

    const portfolio = portfolioSnap.data();
    const holding = holdingSnap.data();

    const currentQuantity = Number(holding.quantity);
    const currentInvested = Number(holding.investedAmount);
    const averagePrice = Number(holding.averagePrice);

    if (
      !Number.isSafeInteger(currentQuantity) ||
      currentQuantity <= 0 ||
      currentQuantity < quantity
    ) {
      throw new Error("Insufficient shares to sell.");
    }

    if (
      !Number.isFinite(currentInvested) ||
      !Number.isFinite(averagePrice) ||
      currentInvested < 0 ||
      averagePrice <= 0
    ) {
      throw new Error("Invalid holding data.");
    }

    // Include full remaining cost basis when selling all shares.
    const costBasis =
      quantity === currentQuantity
        ? currentInvested
        : averagePrice * quantity;

    if (
      !Number.isFinite(costBasis) ||
      costBasis < 0 ||
      costBasis > currentInvested
    ) {
      throw new Error("Invalid selling cost calculation.");
    }

    const realizedProfitLoss = netAmount - costBasis;

    const remainingQuantity = currentQuantity - quantity;

    const remainingInvested = Math.max(
      0,
      currentInvested - costBasis
    );

    const cashBalance = Number(portfolio.cashBalance);
    const investedAmount = Number(portfolio.investedAmount);

    if (
      !Number.isFinite(cashBalance) ||
      cashBalance < 0 ||
      !Number.isFinite(investedAmount) ||
      investedAmount < 0
    ) {
      throw new Error("Invalid portfolio data.");
    }

    const newCashBalance = cashBalance + netAmount;

    const newInvestedAmount = Math.max(
      0,
      investedAmount - costBasis
    );

    const previousRealizedProfitLoss = Number(
      portfolio.realizedProfitLoss || 0
    );

    if (!Number.isFinite(previousRealizedProfitLoss)) {
      throw new Error("Invalid realized profit/loss data.");
    }

    const newRealizedProfitLoss =
      previousRealizedProfitLoss + realizedProfitLoss;

    const newTotalValue =
      newCashBalance + newInvestedAmount;

    if (
      !Number.isFinite(newCashBalance) ||
      !Number.isFinite(newInvestedAmount) ||
      !Number.isFinite(newRealizedProfitLoss) ||
      !Number.isFinite(newTotalValue)
    ) {
      throw new Error("Invalid portfolio calculation.");
    }

    const tradeDate = new Date();

    transaction.update(portfolioRef, {
      cashBalance: newCashBalance,
      investedAmount: newInvestedAmount,
      totalValue: newTotalValue,
      realizedProfitLoss: newRealizedProfitLoss,
      updatedAt: tradeDate,
    });

    if (remainingQuantity === 0) {
      transaction.delete(holdingRef);
    } else {
      transaction.update(holdingRef, {
        quantity: remainingQuantity,
        investedAmount: remainingInvested,
        averagePrice,
        updatedAt: tradeDate,
      });
    }

    transaction.set(transactionRef, {
      type: "SELL",
      symbol: stockSymbol,
      quantity,
      price,
      totalAmount,
      brokerageFee,
      netAmount,
      costBasis,
      realizedProfitLoss,
      createdAt: tradeDate,
    });

    // Record historical portfolio snapshot
    transaction.set(snapshotRef, {
      eventType: "SELL",
      symbol: stockSymbol,
      quantity,
      tradePrice: price,
      cashBalance: newCashBalance,
      investedAmount: newInvestedAmount,
      realizedProfitLoss: newRealizedProfitLoss,
      portfolioValue: newTotalValue,
      valuationType: "CASH_PLUS_COST_BASIS",
      createdAt: tradeDate,
    });
  });

  return {
    success: true,
    message: `Successfully sold ${quantity} shares of ${stockSymbol}. Brokerage fee: ₹${brokerageFee.toFixed(2)}.`,
  };
};
