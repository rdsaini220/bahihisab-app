export interface ParsedReceipt {
  amount: string | null;
  merchantName: string | null;
  date: string | null;
  upiRef: string | null;
  appSource: string | null;
  type: 'CREDIT' | 'DEBIT' | 'UNKNOWN';
  notes: string | null;
  imageUri?: string | null;
}

export const parsePaymentScreenshot = (ocrText: string | null): ParsedReceipt | null => {
  if (!ocrText) return null;

  const cleanedText = ocrText.replace(/\r\n|\r/g, '\n');

  // Filter out top status bar line (clock + signal/speed/battery) and common action buttons
  const lines = cleanedText.split('\n');
  const filteredLines = lines.filter((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    // Strip top status bar line if it contains time + network speed/battery (e.g., 12:51 44.7 KB/s 100%)
    if (
      index <= 1 &&
      /^[0-9]{1,2}:[0-9]{2}\s+.*(?:KB\/[Ss]|MB\/[Ss]|kbps|mbps|VoWiFi|VoLTE|100%)/i.test(trimmed)
    )
      return false;
    if (/(?:VoWiFi|VoLTE|KB\/[Ss]|MB\/[Ss]|kbps|mbps)/i.test(trimmed)) return false;
    if (
      /^(?:Contact PhonePe Support|Powered by|YES BANK|Transfer Details|Send Again|View History|Split Expense|Share Receipt|Again|Expense|History)/i.test(
        trimmed
      )
    )
      return false;
    return true;
  });
  const mainBodyText = filteredLines.join('\n');

  const result: ParsedReceipt = {
    amount: null,
    merchantName: null,
    date: null,
    upiRef: null,
    appSource: 'Unknown',
    type: 'UNKNOWN',
    notes: null,
  };

  // 1. App Source Detection (Supports PhonePe, GPay, Paytm, Amazon Pay, BHIM, CRED, YONO, Banks)
  if (/PhonePe Transaction ID/i.test(cleanedText)) result.appSource = 'PhonePe';
  else if (/Google transaction ID|Google Pay|GPay/i.test(cleanedText))
    result.appSource = 'Google Pay';
  else if (/PhonePe/i.test(cleanedText)) result.appSource = 'PhonePe';
  else if (/\b(?:SBI|State Bank of India|YONO)\b/i.test(cleanedText)) result.appSource = 'SBI';
  else if (/\bHDFC\b/i.test(cleanedText)) result.appSource = 'HDFC';
  else if (/\bICICI\b/i.test(cleanedText)) result.appSource = 'ICICI';
  else if (/\bAxis Bank\b/i.test(cleanedText)) result.appSource = 'Axis';
  else if (/\bKotak\b/i.test(cleanedText)) result.appSource = 'Kotak';
  else if (/\bPaytm\b/i.test(cleanedText)) result.appSource = 'Paytm';
  else if (/Amazon Pay/i.test(cleanedText)) result.appSource = 'Amazon Pay';
  else if (/\bCRED\b/.test(cleanedText)) result.appSource = 'CRED';
  else if (/PayZapp/i.test(cleanedText)) result.appSource = 'PayZapp';
  else if (/Mobikwik/i.test(cleanedText)) result.appSource = 'Mobikwik';
  else if (/Freecharge/i.test(cleanedText)) result.appSource = 'Freecharge';
  else if (/WhatsApp/i.test(cleanedText)) result.appSource = 'WhatsApp Pay';
  else if (/BHIM/i.test(cleanedText)) result.appSource = 'BHIM';

  // 2. Transaction Type (DEBIT vs CREDIT)
  const isCredit =
    /(?:Received\s+(?:from|Rs|₹)|Payment\s+from|Credited\s+(?:to|by|with)|Added\s+to|Refund\s+(?:from|of)|\bReceived\b|\bCredited\b|\bCredit\b|Transfer\s+from)/i.test(
      cleanedText
    );
  const isDebit =
    /(?:Paid\s+(?:to|Rs|₹)|Payment\s+to|Debited\s+(?:from|by|for)|Sent\s+(?:to|Rs|₹|\d)|Transfer\s+to|Transferred\s+to|\bPaid\b|\bDebit\b|\bDebited\b|\bSent\b)/i.test(
      cleanedText
    );

  if (isDebit && !isCredit) {
    result.type = 'DEBIT';
  } else if (isCredit && !isDebit) {
    result.type = 'CREDIT';
  } else if (isDebit && isCredit) {
    // Both present, e.g. "debited for Rs 500 and credited to VPA xyz" -> user account was debited
    if (/debited|paid|sent/i.test(cleanedText)) {
      result.type = 'DEBIT';
    } else {
      result.type = 'CREDIT';
    }
  }

  // Google Pay incoming receipts commonly say "From <sender>" and
  // "Payment from <UPI app>" instead of "Received from".
  if (
    result.type === 'UNKNOWN' &&
    result.appSource === 'Google Pay' &&
    /(?:^|\n)\s*From\s*:?\s*[A-Za-z]/im.test(mainBodyText)
  ) {
    result.type = 'CREDIT';
  }

  // 3. Date & Time Extraction
  let extractedDateStr: string | null = null;

  // Pattern A: Time before date, e.g., "12:45 PM on 11 Sep 2026" or "01:05 PM, 11-Sep-2026"
  const timeBeforeDateRegex =
    /([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:am|pm|AM|PM)?\s*(?:on|,|\s)+[0-3]?[0-9][\s,.-]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,.-]+(?:20)?[0-9]{2})/i;
  const timeBeforeMatch = mainBodyText.match(timeBeforeDateRegex);
  if (timeBeforeMatch) {
    extractedDateStr = timeBeforeMatch[1].trim();
  }

  // Pattern B: Date before time, e.g., "11 Sep 2026 at 12:45 PM"
  if (!extractedDateStr) {
    const dateBeforeTimeRegex =
      /([0-3]?[0-9][\s,.-]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,.-]+(?:20)?[0-9]{2}(?:(?:[\s,.\n]|at)+[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:am|pm|AM|PM)?)?)/i;
    const textDateMatch = mainBodyText.match(dateBeforeTimeRegex);
    if (textDateMatch) {
      extractedDateStr = textDateMatch[1].replace(/\n/g, ' ').trim();
    }
  }

  // Pattern C: Bank SMS short date, e.g. "on 11Sep26" or "11-Sep-26"
  if (!extractedDateStr) {
    const bankSmsDateRegex =
      /\b([0-3]?[0-9][\s-]*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s-]*(?:20)?[0-9]{2})\b/i;
    const bankDateMatch = mainBodyText.match(bankSmsDateRegex);
    if (bankDateMatch) {
      extractedDateStr = bankDateMatch[1].trim();
    }
  }

  // Pattern D: Numeric date, e.g. "11/09/2026" or "2026-09-11" or "11-09-26"
  if (!extractedDateStr) {
    const numericDateTimeRegex =
      /((?:[0-3]?[0-9][\/\.-][0-1]?[0-9][\/\.-](?:20)?[0-9]{2}|20[0-9]{2}[\/\.-][0-1]?[0-9][\/\.-][0-3]?[0-9])(?:(?:[\s,.\n]|at)+[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:am|pm|AM|PM)?)?)/i;
    const numDateMatch = mainBodyText.match(numericDateTimeRegex);
    if (numDateMatch) {
      extractedDateStr = numDateMatch[1].replace(/\n/g, ' ').trim();
    }
  }

  result.date = extractedDateStr;

  // 4. Multi-Stage Amount Extraction with Phone, Account & UTR Protection
  let textForAmount = mainBodyText;
  if (extractedDateStr) {
    textForAmount = textForAmount.replace(extractedDateStr, ' ');
  }
  textForAmount = textForAmount.replace(
    /(?:[0-3]?[0-9][\s,.-]+)?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,.-]+20?[0-9]{2}/gi,
    ' '
  );

  // MASKING STEP 1: Mask 10-digit Indian Mobile Numbers (+91 9876543210 or 9876543210)
  textForAmount = textForAmount.replace(/(?:\+?91[\s.-]?)?[6-9]\d{9}/g, ' ');

  // MASKING STEP 2: Mask Account Numbers (A/C 1234567890 or Account XX1234 or a/c **1234)
  textForAmount = textForAmount.replace(/(?:A\/C|Account|Acct|A\/c)[\s.:#*-]*\w{4,16}/gi, ' ');

  // MASKING STEP 3: Mask 12+ digit transaction IDs, UTRs, and RRNs (e.g., 425512345678, T2609...)
  textForAmount = textForAmount.replace(/[A-Za-z0-9]{12,28}/g, ' ');

  let extractedAmount: string | null = null;

  // Pattern A: Currency Prefix (₹1,500.00, Rs. 500, Rs 500, INR 1200, F40)
  const prefixAmountRegex = /(?:₹|Rs\.?|INR|\u20B9|\bF\b)[\s\xa0\n]*([0-9,]+(?:\.[0-9]{1,2})?)/gi;
  let prefixMatch;
  while ((prefixMatch = prefixAmountRegex.exec(textForAmount)) !== null) {
    if (prefixMatch[1]) {
      const rawNum = prefixMatch[1].replace(/,/g, '');
      const parsedVal = parseFloat(rawNum);
      if (!isNaN(parsedVal) && parsedVal > 0) {
        extractedAmount = rawNum;
        break;
      }
    }
  }

  // Pattern B: Currency Suffix (500 rs, 500/-, 500.00 INR, 1500 rupees, 500.00/-)
  if (!extractedAmount) {
    const suffixAmountRegex =
      /(?:^|[\s\n])([0-9,]+(?:\.[0-9]{1,2})?)[\s\xa0\n]*(?:₹|Rs\.?|INR|\u20B9|\/-|\/=|rupees|rs\b)/gi;
    let suffixMatch;
    while ((suffixMatch = suffixAmountRegex.exec(textForAmount)) !== null) {
      if (suffixMatch[1]) {
        const rawNum = suffixMatch[1].replace(/,/g, '');
        const parsedVal = parseFloat(rawNum);
        if (!isNaN(parsedVal) && parsedVal > 0) {
          extractedAmount = rawNum;
          break;
        }
      }
    }
  }

  // Pattern C: Comma-formatted amount (e.g. 12,000 or 1,500.00)
  if (!extractedAmount) {
    const commaAmountRegex = /(?:^|[\s\n])([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{1,2})?)(?:[\s\n]|$)/;
    const commaMatch = textForAmount.match(commaAmountRegex);
    if (commaMatch && commaMatch[1]) {
      const rawNum = commaMatch[1].replace(/,/g, '');
      const parsedVal = parseFloat(rawNum);
      if (!isNaN(parsedVal) && parsedVal > 0) {
        extractedAmount = rawNum;
      }
    }
  }

  // Pattern D: ML Kit reading ₹40 as 740 or F40
  if (!extractedAmount) {
    const misreadRupeeMatch = textForAmount.match(
      /(?:Debited from|Paid to|Payment to|Sent to|[A-Z\s]+)\s*\n\s*(?:F|7)?([0-9]{2,5}(?:\.[0-9]{1,2})?)/i
    );
    if (misreadRupeeMatch && misreadRupeeMatch[1]) {
      extractedAmount = misreadRupeeMatch[1];
    }
  }

  // Pattern E: Standalone number fallback
  if (!extractedAmount) {
    const fallbackMatch = textForAmount.match(
      /(?:^|[\s\n])([1-9][0-9]{0,5}(?:\.[0-9]{1,2})?)(?:[\s\n]|$)/
    );
    if (fallbackMatch && fallbackMatch[1]) {
      extractedAmount = fallbackMatch[1];
    }
  }

  result.amount = extractedAmount;

  // 5. UPI Ref / UTR / RRN / Transaction ID Extraction
  const utrMatch = cleanedText.match(/(?:UTR|RRN)[\s:.-]*([A-Za-z0-9]{12,24})/i);
  const upiMatch = cleanedText.match(
    /(?:UPI\s*Ref(?:\s*No)?|Txn\s*ID|Ref\s*No|\bRef\b|Transaction\s*ID|UPI\s*transaction\s*ID|Order\s*ID|UPI:)[\s:.-]*([A-Za-z0-9]{12,24})/i
  );

  if (utrMatch) {
    result.upiRef = utrMatch[1];
  } else if (upiMatch) {
    result.upiRef = upiMatch[1];
  }

  const notesArray: string[] = [];
  if (result.upiRef) notesArray.push(`Ref: ${result.upiRef}`);

  const gpayIdMatch = cleanedText.match(/Google transaction ID\s*:?\s*([A-Za-z0-9]{12,28})/i);
  if (gpayIdMatch && gpayIdMatch[1] !== result.upiRef) {
    notesArray.push(`GPay Txn: ${gpayIdMatch[1]}`);
  }

  const phonepeIdMatch = cleanedText.match(/PhonePe Transaction ID\s*:?\s*([A-Za-z0-9]{12,28})/i);
  if (phonepeIdMatch && phonepeIdMatch[1] !== result.upiRef) {
    notesArray.push(`PhonePe Txn: ${phonepeIdMatch[1]}`);
  }

  if (notesArray.length > 0) {
    result.notes = notesArray.join(' | ');
  }

  // 6. Merchant / Receiver / Sender Name Extraction
  const cleanCandidate = (raw: string): string => {
    return raw
      .replace(/Banking Name\s*:?/i, '')
      .replace(/^(?:To|From)\s*:?/i, '')
      .replace(/\+?91[\s\d-]+/g, '')
      .replace(/(?:₹|Rs\.?|INR|\u20B9|\bF\b)[\s\xa0\n]*[0-9,.]+/gi, '')
      .replace(/\b[0-9,.]+\b/g, '')
      .replace(/\s+[a-zA-Z0-9._-]+@[a-zA-Z]+/g, '') // Strip UPI ID like user@okaxis
      .replace(/(?:using\s+|on\s+)?(?:Google Pay|GPay|PhonePe|Paytm|WhatsApp|BHIM|UPI)/gi, '')
      .replace(/(?:completed|successful|successfully|pending)/gi, '')
      .replace(/^(?!(?:MD|DR|MR|MS|SK)\b)[A-Z]{2}\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/, '$1')
      .replace(/\s*\(.*?\)/g, '')
      .trim();
  };

  const isValidName = (candidate: string): boolean =>
    candidate.length >= 2 &&
    !/^(?:WiFi|VoWiFi|VoLTE|PhonePe|Debited|Credited|Google Pay|GPay|Bank|Account|UPI|Completed)$/i.test(
      candidate
    );

  // Google Pay's details card uses labelled, same-line fields such as
  // "To: RADHESHYAM SAINI" and "From: Rajaram Prajapat". Pick the party
  // opposite the current user according to the detected transaction direction.
  const preferredPartyLabel =
    result.type === 'CREDIT' ? 'From' : result.type === 'DEBIT' ? 'To' : null;
  if (preferredPartyLabel) {
    const labelledPartyRegex = new RegExp(
      `(?:^|\\n)\\s*${preferredPartyLabel}\\s*:?\\s*([A-Za-z][A-Za-z .'’-]{1,80}?)(?=\\s*\\n|$)`,
      'im'
    );
    const labelledPartyMatch = mainBodyText.match(labelledPartyRegex);
    if (labelledPartyMatch?.[1]) {
      const cand = cleanCandidate(labelledPartyMatch[1]);
      if (isValidName(cand)) result.merchantName = cand;
    }
  }

  // Check Pattern 1: Inline sentence like "Paid ₹500 to Ramesh Kumar using Google Pay" or "Sent 500 to Sharma"
  const inlineMatch =
    !result.merchantName &&
    mainBodyText.match(
      /(?:Paid|Payment|Sent|Transfer|Transferred|Received)\s+(?:(?:₹|Rs\.?|INR)?\s*[0-9,.]+\s*(?:rs|rupees|\/-)?\s+)?(?:to|from)\s+([A-Za-z\s.'-]+?)(?:\s+(?:using|on|via|ref|txnid|upi|for|at|on\b)|[.,\n]|$)/i
    );
  if (inlineMatch && inlineMatch[1]) {
    const cand = cleanCandidate(inlineMatch[1]);
    if (isValidName(cand)) {
      result.merchantName = cand;
    }
  }

  // Check Pattern 2a: Bank SMS format, e.g. "transfer from RADHE MOHAN SAINI Ref No..." or "credited to VPA xyz@okaxis (Radhe Saini)"
  if (!result.merchantName) {
    const bankSmsNameMatch = mainBodyText.match(
      /(?:transfer from|credited to|debited to|info\/)\s*([A-Za-z0-9\s.'@_-]+?)(?:\s+(?:Ref|UPI|on|by|\/|\.)|[,\n]|$)/i
    );
    if (bankSmsNameMatch && bankSmsNameMatch[1]) {
      const cand = cleanCandidate(bankSmsNameMatch[1]);
      if (cand.length >= 2 && !/^(?:WiFi|VoWiFi|VoLTE|Bank|Account)$/i.test(cand)) {
        result.merchantName = cand;
      }
    }
  }

  // Check Pattern 2b: VPA match like "to VPA merchant@paytm" or "to VPA radhe@okaxis (Radhe Saini)"
  if (!result.merchantName) {
    const vpaMatch = mainBodyText.match(
      /to VPA\s+([A-Za-z0-9_.-]+)(?:@([A-Za-z]+))?(?:\s*\(([^)]+)\))?/i
    );
    if (vpaMatch) {
      const explicitName = vpaMatch[3]?.trim();
      const vpaUsername = vpaMatch[1]?.trim();
      const cand = cleanCandidate(explicitName || vpaUsername || '');
      if (cand.length >= 2 && !/^(?:WiFi|VoWiFi|VoLTE|Bank|Account)$/i.test(cand)) {
        result.merchantName = cand;
      }
    }
  }

  // Check Pattern 3: Multiline label like "Paid to\nSharma Sweets" or "To\nSharma Sweets"
  if (!result.merchantName) {
    const linesAfterKeyword = mainBodyText.split(
      /(?:Received from|Paid to|Payment to|Sent to|Transfer to|Transferred to|To|From)\s*:?\s*\n/i
    );
    if (linesAfterKeyword.length > 1) {
      const blockLines = linesAfterKeyword[1].split('\n');
      for (const l of blockLines) {
        const trimmed = l.trim();
        if (!trimmed) continue;
        // Skip lines containing only digits/amounts/phone numbers/punctuation
        if (/^[\d\s,.\u20B9₹+()-]+$/.test(trimmed)) continue;
        // Skip noise words
        if (
          /^(?:WiFi|VoWiFi|VoLTE|PhonePe|Debited|Credited|Google Pay|GPay|Transfer|Banking Name|UPI ID|A\/C|Account)/i.test(
            trimmed
          )
        )
          continue;

        const nameCandidate = cleanCandidate(trimmed);
        if (nameCandidate.length > 1) {
          result.merchantName = nameCandidate;
          break;
        }
      }
    }
  }

  return result;
};
