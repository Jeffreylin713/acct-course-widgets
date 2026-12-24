/* ============================================================
   COURSE + WIDGET REGISTRY
   This is the only file you edit to add a course, a chapter,
   or a widget. Pages read from it.
   status: "live" shows a link; "soon" shows a grey placeholder.
   ============================================================ */
window.SITE = {
  instructor: "Jeffrey",
  school: "University of Arkansas at Little Rock",
  courses: {
    "intermediate-1": {
      code: "30053",
      title: "Intermediate Accounting I",
      blurb: "Financial reporting framework, the conceptual framework, income statement and balance sheet, revenue recognition, time value of money, cash and receivables, and inventory.",
      syllabus: "",            // paste a link to the syllabus when ready
      chapters: [
        { name: "Getting started", widgets: [
          { title: "Example widget: Present value of a lump sum",
            desc: "Template showing the pattern: explain, try it with fresh numbers, check your answer.",
            href: "../widgets/intermediate-1/example-present-value.html", status: "live" }
        ]},
        { name: "Chapter 2", widgets: [
          { title: "Year-end adjusting entries",
            desc: "Six year-end situations, new numbers every round. Pick the accounts, post the entry, and see the T-accounts change.",
            href: "../widgets/intermediate-1/ch2-adjusting-entries.html", status: "live" },
          { title: "Closing the books",
            desc: "Sort temporary and permanent accounts, build the closing entries, and find ending retained earnings.",
            href: "../widgets/intermediate-1/ch2-closing-entries.html", status: "live" }
        ]},
        { name: "Chapter 3", widgets: [
          { title: "Find the missing balances", desc: "Use the current ratio to work out what the balance sheet leaves blank. Practice for E3-1.",
            href: "../widgets/intermediate-1/ch3-missing-balances.html", status: "live" },
          { title: "Classify the accounts", desc: "File each account in the right group, spot the contra accounts, and make both sides balance. Practice for E3-2.",
            href: "../widgets/intermediate-1/ch3-classify-accounts.html", status: "live" },
          { title: "Roll the balance sheet forward", desc: "Post a year of entries to T-accounts, then build the classified balance sheet. Practice for E3-9.",
            href: "../widgets/intermediate-1/ch3-roll-forward.html", status: "live" },
          { title: "Compute and read the ratios", desc: "Build four ratios from the statements and compare the company with its industry. Practice for E3-17.",
            href: "../widgets/intermediate-1/ch3-ratio-analyst.html", status: "live" },
          { title: "How actions move the ratios", desc: "Predict increase, decrease, or no effect, and see the fraction change right away. Ratios start above or below 1.0, so answers change between rounds. Practice for E3-20.",
            href: "../widgets/intermediate-1/ch3-ratio-effects.html", status: "live" }
        ]},
        { name: "Chapter 4: Income statement and statement of cash flows", widgets: [
          { title: "One company, two income statements",
            desc: "Build a single-step and a multiple-step income statement from the same trial balance.",
            href: "../widgets/intermediate-1/ch4-income-statement.html", status: "live" },
          { title: "Where does it go? Cash flow categories",
            desc: "Classify transactions as operating, investing, financing or noncash and watch the statement build.",
            href: "../widgets/intermediate-1/ch4-cash-flow-categories.html", status: "live" },
          { title: "From net income to cash",
            desc: "Prepare the operating activities section with the indirect method. T-accounts show why each line is added or subtracted.",
            href: "../widgets/intermediate-1/ch4-operating-cash-flows.html", status: "live" }
        ]},
        { name: "Chapter 5: Time value of money", widgets: [
          { title: "Present value of uneven payments",
            desc: "Bring several payments back to today, one at a time, and add them up. (Like E5-4)",
            href: "../widgets/intermediate-1/ch5-uneven-payments.html", status: "live" },
          { title: "Deferred annuity: what is the note worth?",
            desc: "Value a note whose payments start years from now. Two routes should meet at one answer. (Like E5-11)",
            href: "../widgets/intermediate-1/ch5-deferred-annuity.html", status: "live" },
          { title: "Bond issue: price it, then record it",
            desc: "Predict discount or premium, price the bonds, and post the entry. (Like E5-16)",
            href: "../widgets/intermediate-1/ch5-bond-issue.html", status: "live" }
        ]},
        { name: "Chapter 6", widgets: [
          { title: "Will we get the bonus?",
            desc: "Decide when a likely bonus belongs in revenue, using the most likely amount, and record each entry through payment.",
            href: "../widgets/intermediate-1/ch6-bonus-most-likely.html", status: "live" },
          { title: "Bonus or refund?",
            desc: "Price a contract at its expected value, record monthly revenue, and catch up when the odds change.",
            href: "../widgets/intermediate-1/ch6-bonus-expected-value.html", status: "live" },
          { title: "Build it over three years",
            desc: "Percent complete, revenue, and gross profit on a long-term contract, compared with waiting until completion.",
            href: "../widgets/intermediate-1/ch6-long-term-contract.html", status: "live" }
        ]},
        { name: "Chapter 7: Cash and receivables", widgets: [
          { title: "Bank reconciliation from the documents",
            desc: "Dig the deposits in transit and outstanding checks out of last month's reconciliation, the books and the bank statement, then reconcile and record the entry. Practice for P7-14.",
            href: "../widgets/intermediate-1/ch7-bank-reconciliation.html", status: "live" },
          { title: "Cash discounts: gross and net",
            desc: "One sale recorded two ways. See what each method shows when the customer pays early or late. Practice for E7-6 and E7-7.",
            href: "../widgets/intermediate-1/ch7-cash-discounts.html", status: "live" },
          { title: "Cash from receivables: borrow or sell",
            desc: "Assign receivables for a loan or sell them to a factor. Follow the cash and record both entries. Practice for E7-23 and E7-24.",
            href: "../widgets/intermediate-1/ch7-receivables-financing.html", status: "live" }
        ]},
        { name: "Chapter 8: Inventory", widgets: [
          { title: "Two systems, one inventory",
            desc: "Record a year of inventory events under the perpetual and periodic systems side by side. Practice for E8-4.",
            href: "../widgets/intermediate-1/ch8-inventory-systems.html", status: "live" },
          { title: "Cost flow lab: FIFO, LIFO, average",
            desc: "Each round draws periodic or perpetual with FIFO, LIFO or average cost. Find ending inventory and cost of goods sold. Practice for E8-13 and E8-14.",
            href: "../widgets/intermediate-1/ch8-cost-flow.html", status: "live" }
        ]},
        { name: "Chapter 9: Inventories, additional issues", widgets: [
          { title: "Between the floor and the ceiling",
            desc: "Find the ceiling, floor and market for five products, then apply lower of cost or market. Practice for E9-5.",
            href: "../widgets/intermediate-1/ch9-lower-of-cost-or-market.html", status: "live" },
          { title: "Changing the inventory method",
            desc: "Record a change between FIFO and average cost and work out the effect on last year's cost of goods sold. Practice for E9-24.",
            href: "../widgets/intermediate-1/ch9-method-change.html", status: "live" },
          { title: "The inventory error that fixes itself",
            desc: "Follow two ending inventory errors through the statements, then correct the books. Practice for E9-25.",
            href: "../widgets/intermediate-1/ch9-inventory-errors.html", status: "live" }
        ]},
        { name: "Chapter 10: Property, plant, and equipment", widgets: [
          { title: "Land and building: what goes in the cost?",
            desc: "Sort the costs, split one price between two assets, then see what changes if the building is torn down. (Like E10-3)",
            href: "../widgets/intermediate-1/ch10-land-building.html", status: "live" },
          { title: "Goodwill: what did the buyer really pay for?",
            desc: "Choose book or fair value, find the gap between price and net assets, and record the purchase. (Like E10-6)",
            href: "../widgets/intermediate-1/ch10-goodwill.html", status: "live" },
          { title: "Trading in old equipment: gain or loss?",
            desc: "Record the same trade with a gain and with a loss, then slide the fair value and watch the entry change. (Like E10-14 and E10-15)",
            href: "../widgets/intermediate-1/ch10-equipment-exchange.html", status: "live" },
          { title: "Capitalizing interest: one rate",
            desc: "Weight each payment on a month bar, then find the interest to capitalize. (Like E10-23)",
            href: "../widgets/intermediate-1/ch10-interest-capitalization.html", status: "live" },
          { title: "Capitalizing interest: a construction loan and other debt",
            desc: "A two-year project with the specific interest method, through building cost and interest expense. (Like P10-9)",
            href: "../widgets/intermediate-1/ch10-interest-specific.html", status: "live" }
        ]},
        { name: "Chapter 11: Property, plant, and equipment after purchase", widgets: [
          { title: "Sell a long-lived asset",
            desc: "Update depreciation to the sale date, then record the sale once at a gain and once at a loss. (Like E11-11)",
            href: "../widgets/intermediate-1/ch11-sell-an-asset.html", status: "live" },
          { title: "Change a depreciation estimate",
            desc: "A new life and a new residual value arrive partway through. Work forward from book value and watch the line bend. (Like E11-23)",
            href: "../widgets/intermediate-1/ch11-change-in-estimate.html", status: "live" },
          { title: "Property, plant, and equipment: one full year",
            desc: "One balance sheet, a building, and three machines. Work through five parts and complete the year-end section. (Like P11-9)",
            href: "../widgets/intermediate-1/ch11-ppe-section.html", status: "live" },
          { title: "Test assets for impairment",
            desc: "Run the two-step test on four asset groups. Some look impaired and aren't. (Like E11-27)",
            href: "../widgets/intermediate-1/ch11-impairment-test.html", status: "live" },
          { title: "Goodwill: buy it, then test it",
            desc: "Record a purchase, pick the right figures for the impairment test, and record any loss. (Like E11-33)",
            href: "../widgets/intermediate-1/ch11-goodwill.html", status: "live" }
        ]}
        // { name: "Chapter 1: ...", widgets: [ { title, desc, href, status } ] },
      ]
    },
    "auditing": {
      code: "45163",
      title: "Auditing",
      blurb: "Audit standards and the audit report, professional ethics, audit evidence, risk assessment and materiality, internal control, audit sampling, and auditing transaction cycles.",
      syllabus: "",
      chapters: []
    }
  }
};
