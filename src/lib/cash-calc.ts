export type CashDirection = "MASUK" | "KELUAR";

export type CashMovement = {
     id: string;
     date: string;
     direction: CashDirection;
     amount: bigint;
     description: string;
};

export type CashMovementWithBalance = CashMovement & { balance: bigint };

export type CashTotals = {
     totalIn: bigint;
     totalOut: bigint;
     balance: bigint;
};

export function cashBalance(openingBalance: bigint, totalIn: bigint, totalOut: bigint): bigint {
     return openingBalance + totalIn - totalOut;
}

export function sortCashMovements<T extends CashMovement>(movements: readonly T[]): T[] {
     return [...movements].sort((a, b) => {
          const dateOrder = a.date.localeCompare(b.date);
          if (dateOrder !== 0) return dateOrder;
          if (a.direction !== b.direction) return a.direction === "MASUK" ? -1 : 1;
          return a.id.localeCompare(b.id);
     });
}

export function cashTotals(openingBalance: bigint, movements: readonly CashMovement[]): CashTotals {
     let totalIn = BigInt(0);
     let totalOut = BigInt(0);

     for (const movement of movements) {
          if (movement.direction === "MASUK") totalIn += movement.amount;
          else totalOut += movement.amount;
     }

     return { totalIn, totalOut, balance: cashBalance(openingBalance, totalIn, totalOut) };
}

export function withRunningBalances(
     openingBalance: bigint,
     movements: readonly CashMovement[],
): CashMovementWithBalance[] {
     let balance = openingBalance;
     return sortCashMovements(movements).map((movement) => {
          balance += movement.direction === "MASUK" ? movement.amount : -movement.amount;
          return { ...movement, balance };
     });
}
