// Shared data shapes from CONTRACT.md. Change only after agreeing in the team group.

export type Row = {
  name: string;
  paid: boolean;
  amount: number | null;
  raw: string; // the original line from the WhatsApp list
};

export type WarningType = "missing" | "unticked" | "amount_changed" | "duplicate" | "new";

export type Warning = {
  type: WarningType;
  name: string;
  before?: string;
  after?: string;
};

export type Paste = {
  id: string;
  pastedAt: string; // ISO time
  rows: Row[];
  warnings: Warning[];
};

export type Spend = {
  id: string;
  date: string;
  shop: string;
  total: number;
  category: string;
  paidBy: "club" | string; // "club" or the member's name
  repaid: boolean;
  receiptId?: string; // set when the spend came from a receipt photo (see CONTRACT.md)
};

export type Budget = {
  target: number;
  fromMembers: number;
  fromSponsors: number;
  spent: number;
  owedBack: number;
  balance: number;
};
