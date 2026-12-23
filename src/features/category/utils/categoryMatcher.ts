import { Category } from '../types';

/**
 * Client-Side Category Keyword Dictionary.
 * Fully aligned with AI Financial Bot Pillars (Investments, Debt Payoff, Expense Cutbacks, Savings, Income Growth).
 */
const KEYWORD_CATEGORY_MAP: Record<string, string[]> = {
  Groceries: [
    'groceries',
    'grocery',
    'blinkit',
    'zepto',
    'instamart',
    'dmart',
    'bigbasket',
    'supermarket',
    'bazaar',
    'star bazaar',
    'provision',
    'veggies',
    'milk',
    'dairy',
    'vegetable',
    'vegetables',
    'fruit',
    'fruits',
    'store',
    'kirana',
    'mart',
    'reliance fresh',
    'more megastore',
    'nature basket',
    'country delight',
    'mother dairy',
    'amul',
  ],
  'Online Food Delivery': ['swiggy', 'zomato', 'eats', 'swiggy it', 'uber eats'],
  'Coffee & Tea': [
    'coffee',
    'starbucks',
    'chai',
    'tea',
    'tea post',
    'chaayos',
    'third wave',
    'cafe',
    'ccd',
  ],
  'Snacks & Sweets': [
    'cookie',
    'cookies',
    'bakery',
    'sweets',
    'sweet',
    'snack',
    'snacks',
    'haldiram',
    'bikanervala',
    'cake',
    'pastry',
  ],
  'Fast Food': [
    'mcdonald',
    'mcdonalds',
    'domino',
    'dominos',
    'burger',
    'pizza',
    'kfc',
    'subway',
    'taco bell',
  ],
  'Dining Out': [
    'restaurant',
    'dhaba',
    'hotel',
    'eatery',
    'canteen',
    'biryani',
    'barbeque',
    'barbeque nation',
    'dinner',
    'lunch',
  ],
  Fuel: [
    'petrol',
    'fuel',
    'diesel',
    'indian oil',
    'iocl',
    'bharat petroleum',
    'bpcl',
    'hpcl',
    'hindustan petroleum',
    'shell',
    'cng',
  ],
  'Taxi & Cab': ['uber', 'ola', 'rapido', 'cab', 'taxi', 'blusmart', 'namma yatri'],
  'Train & IRCTC': ['irctc', 'train', 'railway', 'rail'],
  Metro: ['metro', 'subway', 'card recharge'],
  Flight: ['indigo', 'air india', 'flight', 'airline', 'spicejet', 'akasa'],
  'Toll & Fastag': ['fastag', 'nhai', 'toll', 'toll plaza'],
  'EV Charging': ['ev', 'charging', 'ather', 'tata power ev'],
  'Vehicle Maintenance': [
    'garage',
    'mechanic',
    'puncture',
    'service center',
    'car wash',
    'bike service',
  ],
  Rent: ['rent', 'landlord', 'nobroker', 'house rent'],
  'Maintenance & Society': ['society', 'maintenance', 'apartment fee', 'building fee'],
  'House Maid & Cook': ['maid', 'cook', 'sweeper', 'helper'],
  'Electricity Bill': [
    'electricity',
    'power',
    'bescom',
    'tneb',
    'mahadiscom',
    'mseb',
    'uppcl',
    'electric',
  ],
  'Water Bill': ['water', 'water tanker', 'jal board'],
  'LPG & Gas Cylinder': ['gas', 'cylinder', 'indane', 'bharat gas', 'hp gas'],
  'Broadband & WiFi': ['wifi', 'broadband', 'act fibernet', 'jio fiber', 'airtel xtream'],
  'Mobile Recharge & Bill': [
    'recharge',
    'mobile bill',
    'postpaid',
    'prepaid',
    'jio',
    'airtel',
    'vodafone',
    'vi',
    'bsnl',
  ],
  'DTH & Cable TV': ['dth', 'tata play', 'tata sky', 'dish tv', 'sun direct', 'cable'],
  'Fines, Penalty & Late Fees': [
    'penalty',
    'fine',
    'traffic challan',
    'late fee',
    'bounce charge',
    'overdraft fee',
  ],
  'Clothes & Apparel': [
    'clothes',
    'zara',
    'h&m',
    'uniqlo',
    'max',
    'pantaloons',
    'lifestyle',
    'trends',
    'tshirt',
    'shirt',
    'pants',
    'jeans',
    'apparel',
  ],
  'Impulse Shopping & Fashion': ['impulse', 'sale', 'fashion', 'boutique', 'luxury', 'mall'],
  'Online Shopping': ['amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'meesho app'],
  'Electronics & Tech Gadgets': [
    'electronics',
    'gadget',
    'croma',
    'reliance digital',
    'vijay sales',
    'laptop',
    'phone',
    'iphone',
  ],
  'Beauty & Skincare': ['nykaa', 'purple', 'makeup', 'lipstick', 'cosmetics', 'skincare'],
  'Personal Care & Salon': ['salon', 'parlour', 'barber', 'haircut', 'spa', 'urban company'],
  'Movies & Theater': ['bookmyshow', 'pvr', 'inox', 'cinepolis', 'movie', 'cinema', 'theater'],
  'Gaming & In-App Purchases': [
    'gaming',
    'steam',
    'playstation',
    'xbox',
    'bgmi',
    'in-app',
    'google play purchase',
  ],
  'Music & OTT Subscriptions': [
    'netflix',
    'prime',
    'spotify',
    'youtube',
    'hotstar',
    'gaana',
    'wynk',
    'apple music',
    'ott',
    'subscription',
  ],
  'Medicines & Pharmacy': [
    'pharmacy',
    'apollo',
    '1mg',
    'tata 1mg',
    'pharmeasy',
    'netmeds',
    'chemist',
    'medplus',
    'medicine',
  ],
  'Doctor & Clinic': ['doctor', 'hospital', 'clinic', 'consultation'],
  'Gym & Fitness': ['gym', 'cult.fit', 'cultfit', 'fitness', 'workout'],
  'Books & Study Material': ['book', 'books', 'bookstore', 'stationery'],
  'Online Courses & Certifications': ['udemy', 'coursera', 'unacademy', 'byju', 'scaler', 'upgrad'],
  'Hotels & Stays': ['hotel', 'oyo', 'make my trip', 'goibibo', 'yatra', 'airbnb', 'stay'],
  'Bonus & Incentive': ['bonus', 'incentive', 'reward'],
  'Freelance & Side Hustle': [
    'freelance',
    'freelancing',
    'stipend',
    'consulting',
    'fiverr',
    'upwork',
  ],
  'Business Revenue & Sales': ['business', 'sales', 'revenue', 'vendor payout', 'client payment'],
  'Interest Earned (FD/Bank)': ['interest', 'fd interest', 'bank interest', 'savings interest'],
  'Dividends & Stock Payouts': ['dividend', 'stock dividend', 'payout'],
  'Cashback, Rewards & Referral': ['cashback', 'scratch card', 'reward', 'referral'],
  'Mutual Funds & Equity SIP': [
    'sip',
    'mutual fund',
    'zerodha coin',
    'groww sip',
    'quant',
    'axis mutual',
  ],
  'Indian Stocks & Shares': [
    'stocks',
    'zerodha',
    'groww',
    'angel one',
    'upstox',
    'share market',
    'equity',
  ],
  'US & Global Stocks': ['vested', 'indmoney', 'us stocks', 'nasdaq'],
  'Fixed Deposit & RD (FD/RD)': ['fixed deposit', 'fd', 'rd', 'recurring deposit'],
  'PPF & NPS (Tax Saving)': ['ppf', 'nps', 'elss', 'tax saving'],
  'Digital Gold & Silver': ['gold', 'digital gold', 'sovereign gold', 'sgb', 'jar'],
  'Crypto & Digital Assets': ['crypto', 'bitcoin', 'eth', 'wazirx', 'coinswitch', 'mudrex'],
  'Credit Card Outstanding': [
    'credit card',
    'card bill',
    'cred bill',
    'hdfc card',
    'sbi card',
    'icici card',
  ],
  'BNPL & Instant EMI (Simpl/LazyPay)': [
    'simpl',
    'lazypay',
    'zestmoney',
    'bnpl',
    'snapmint',
    'slice',
  ],
  'Personal Loan EMI': ['personal loan', 'kreditbee', 'moneytap', 'earlysalary', 'navi loan'],
  'Home Loan EMI': ['home loan', 'housing loan', 'home emi'],
  'Vehicle Loan EMI': ['car loan', 'bike loan', 'auto loan'],
  'Hand Loan & Udhar': ['udhar', 'hand loan', 'borrowed'],
  'Friend Payment': ['friend payment', 'friend settle', 'friend pay', 'settle with friend'],
  Payment: ['repayment', 'loan repayment', 'emi repayment'],
  Settlement: ['settlement', 'settle up', 'hisab kitab', 'clear dues'],
  Salary: ['salary', 'stipend', 'payroll', 'wages', 'paycheck'],
  Bills: ['bill', 'bills', 'electricity', 'bijli', 'water bill', 'utility'],
};

const CATEGORY_FALLBACK_ALIASES: Record<string, string[]> = {
  'Dining Out': ['Food'],
  Fuel: ['Travel', 'Transport'],
  'Electricity Bill': ['Bills', 'Utilities'],
  'Water Bill': ['Bills', 'Utilities'],
  Rent: ['Home', 'Bills'],
  Flight: ['Travel'],
  Metro: ['Travel', 'Transport'],
  'Broadband & WiFi': ['Internet', 'Bills'],
  'Mobile Recharge & Bill': ['Mobile Bill', 'Bills'],
  'DTH & Cable TV': ['Cable TV', 'Bills', 'Entertainment'],
  'Clothes & Apparel': ['Clothes', 'Fashion', 'Shopping'],
  'Books & Study Material': ['Study', 'Education'],
  'Online Courses & Certifications': ['Courses', 'Education'],
  'House Maid & Cook': ['Househelp', 'Home'],
  'Maintenance & Society': ['Maintenance', 'Home'],
  'LPG & Gas Cylinder': ['LPG', 'Bills'],
  'Medicines & Pharmacy': ['Medicine', 'Health'],
  'Doctor & Clinic': ['Doctor', 'Health'],
  'Gym & Fitness': ['Gym', 'Health'],
  'Hotels & Stays': ['Hotels', 'Travel'],
  'Movies & Theater': ['Movies', 'Entertainment'],
  'Music & OTT Subscriptions': ['Subscriptions', 'Entertainment'],
  'Gaming & In-App Purchases': ['Gaming', 'Entertainment'],
};

// Common prefixes and action verbs in payment descriptions that should not trigger false category matching
const PREFIX_REGEX =
  /^(?:paid\s+to|received\s+from|payment\s+to|payment\s+from|transferred\s+to|transfer\s+to|sent\s+to|refund\s+from|refund\s+of|money\s+sent\s+to|money\s+received\s+from)\s+/i;

const STOP_WORDS = new Set([
  'paid',
  'pay',
  'paying',
  'payment',
  'payments',
  'received',
  'receive',
  'receiving',
  'sent',
  'send',
  'sending',
  'transfer',
  'transferred',
  'transfers',
  'to',
  'from',
  'for',
  'via',
  'with',
  'in',
  'at',
  'by',
  'the',
  'a',
  'an',
  'and',
  'or',
  'rs',
  'inr',
  'phonepe',
  'gpay',
  'paytm',
  'bhim',
  'upi',
  'app',
  'bank',
  'account',
  'debited',
  'credited',
  'transaction',
  'ref',
  'id',
]);

/**
 * Smart Multi-Stage Category Matcher with Strict TransactionType Priority:
 * 1. Matches categories compatible with active transactionType (matching type, or 'ALL'/untyped).
 * 2. Incompatible categories (e.g. EXPENSE category when type is INCOME) are strictly excluded.
 * 3. Returns null if no compatible category match is found (per user requirement: empty if not found).
 */
export const findBestCategoryMatch = (
  text: string | null | undefined,
  categoriesList: Category[],
  transactionType?: string
): Category | null => {
  if (!text || !text.trim() || !categoriesList || categoriesList.length === 0) {
    return null;
  }

  const normalizedText = text.toLowerCase().trim();
  // Strip action prefix like "Paid to", "Received from"
  const strippedText = normalizedText.replace(PREFIX_REGEX, '').trim();
  const effectiveText = strippedText.length >= 2 ? strippedText : normalizedText;

  const allWords = effectiveText.split(/[\s,.-]+/).filter(Boolean);
  const words = allWords.filter((w) => !STOP_WORDS.has(w) && w.length >= 2);

  // If all words are noise/stop words (e.g. text was just "Paid to" or "PhonePe"), no valid match
  if (words.length === 0 && allWords.every((w) => STOP_WORDS.has(w))) {
    return null;
  }

  // Filter candidates by transactionType compatibility
  // If transactionType is specified (and not 'ALL'), strictly allow ONLY categories
  // that have matching transaction_type OR universal categories ('ALL' or null/undefined)
  const isTypeRestricted = Boolean(transactionType && transactionType !== 'ALL');
  const upperType = transactionType?.toUpperCase();

  const compatibleCandidates = isTypeRestricted
    ? categoriesList.filter((c) => {
        if (!c.transaction_type || c.transaction_type.toUpperCase() === 'ALL') {
          return true;
        }
        return c.transaction_type.toUpperCase() === upperType;
      })
    : categoriesList;

  if (compatibleCandidates.length === 0) {
    return null;
  }

  // Helper matcher function over a candidate subset of categories
  const matchInList = (candidates: Category[]): Category | null => {
    if (candidates.length === 0) return null;

    // STAGE 1: Exact Name Match against effective stripped text or full text
    const exactMatch = candidates.find((cat) => {
      const catLower = cat.name.toLowerCase();
      return catLower === effectiveText || catLower === normalizedText;
    });
    if (exactMatch) return exactMatch;

    // Exact word match in candidates (e.g. "Acme Salary" -> words has "salary", matches category "Salary")
    const exactWordMatch = candidates
      .filter((c) => words.includes(c.name.toLowerCase()) && c.name.length >= 3)
      .sort((a, b) => b.name.length - a.name.length)[0];
    if (exactWordMatch) return exactWordMatch;

    // STAGE 2: Keyword Dictionary Match
    for (const [targetCategoryName, keywords] of Object.entries(KEYWORD_CATEGORY_MAP)) {
      const hasKeyword = keywords.some((kw) => {
        const kwLower = kw.toLowerCase();
        if (kwLower.includes(' ')) {
          return effectiveText.includes(kwLower) || normalizedText.includes(kwLower);
        }
        return words.includes(kwLower);
      });

      if (hasKeyword) {
        const targetLower = targetCategoryName.toLowerCase();

        // Find candidates matching targetCategoryName
        const matchingCandidates = candidates.filter((cat) => {
          const catNameLower = cat.name.toLowerCase();
          return (
            catNameLower === targetLower ||
            catNameLower.includes(targetLower) ||
            targetLower.includes(catNameLower)
          );
        });

        if (matchingCandidates.length > 0) {
          // Sort to prioritize exact match first, then longest matching name (e.g. "Personal Loan" wins over "Personal")
          matchingCandidates.sort((a, b) => {
            const aExact = a.name.toLowerCase() === targetLower ? 1 : 0;
            const bExact = b.name.toLowerCase() === targetLower ? 1 : 0;
            if (aExact !== bExact) return bExact - aExact;
            return b.name.length - a.name.length;
          });
          return matchingCandidates[0];
        }

        // Check fallback aliases for umbrella categories (e.g. "Dining Out" -> "Food", "Fuel" -> "Travel")
        const fallbackAliases = CATEGORY_FALLBACK_ALIASES[targetCategoryName];
        if (fallbackAliases) {
          for (const alias of fallbackAliases) {
            const aliasCat = candidates.find((c) => c.name.toLowerCase() === alias.toLowerCase());
            if (aliasCat) return aliasCat;
          }
        }
      }
    }

    // STAGE 3: Substring Match in Description
    // Only match if the meaningful words or effective description contains category name
    const substringMatches = candidates
      .filter((cat) => {
        const catLower = cat.name.toLowerCase();
        return (
          catLower.length >= 3 &&
          !STOP_WORDS.has(catLower) &&
          (effectiveText.includes(catLower) || words.includes(catLower))
        );
      })
      .sort((a, b) => b.name.length - a.name.length);

    if (substringMatches.length > 0) return substringMatches[0];

    return null;
  };

  // Execution with Strict Transaction Type Priority:
  if (isTypeRestricted) {
    // 1. FIRST PRIORITY: Strict match within categories explicitly matching transactionType
    const strictlyTyped = compatibleCandidates.filter(
      (c) => c.transaction_type && c.transaction_type.toUpperCase() === upperType
    );
    const strictMatch = matchInList(strictlyTyped);
    if (strictMatch) return strictMatch;

    // 2. SECOND PRIORITY: Match within universal ('ALL' or untyped) categories
    const universalTyped = compatibleCandidates.filter(
      (c) => !c.transaction_type || c.transaction_type.toUpperCase() === 'ALL'
    );
    const universalMatch = matchInList(universalTyped);
    if (universalMatch) return universalMatch;

    // 3. User Requirement: "same category nahi mile to kuch assign na kare, empty chhod de"
    // NEVER fall back to incompatible categories!
    return null;
  }

  // If no type restriction ('ALL' or unspecified), search all candidates
  return matchInList(compatibleCandidates);
};
