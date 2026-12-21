# Tax-inclusive vs added-on-top, by country

_Research for Settings change #6: inclusive/exclusive moves from outlet level to the brand, set from the country at brand setup._

| Pattern | Countries | Basis |
|---|---|---|
| **Inclusive** (menu price is what the customer pays) | EU states, UK, Australia, Singapore, UAE, Maldives, Jersey | Consumer-protection or tax law requires displayed prices to include VAT/GST. Singapore and UAE state it explicitly (UAE penalty Dh5,000). |
| **Added on top** | United States, Canada | Menus show pre-tax prices; sales tax or GST/HST is added at payment. US rules vary by state and city. |
| **Mixed / ask** | India | Restaurants may include GST in menu prices or add it to the bill, and must disclose which. Prototype defaults India to inclusive. |

Prototype rule: `brandTaxMode()` reads the brand country (from onboarding, falling back to United States) and returns Inclusive if the country is in the inclusive list, otherwise Additive. Every tax and charge follows it, so no outlet-level or per-tax toggle remains.

Caveats: most sources were commercial or vendor pages, not statutes. Confirm each launch country with the tax authority. Countries not in the list (for example Mexico, Brazil, Gulf states other than UAE and Saudi Arabia) need a decision before launch.

Sources: Shopify tax-inclusive pricing help; IRAS Singapore "displaying and quoting prices"; Gulf News "Is VAT already included in UAE prices"; gov.je price marking; Destination Toronto "Taxes & tipping"; Razorpay / Masters India explainers on GST at restaurants.
