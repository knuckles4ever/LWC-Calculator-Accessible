import { LightningElement } from 'lwc';

// ---- Tax year 2026, single filer. Update these values each January. ----
// Sources: IRS 2026 inflation adjustments; SSA 2026 wage base.
const STANDARD_DEDUCTION = 16100;
const SOCIAL_SECURITY_RATE = 0.062;
const SOCIAL_SECURITY_WAGE_BASE = 184500; // SS tax stops above this amount
const MEDICARE_RATE = 0.0145; // no wage cap
// Note: the 0.9% Additional Medicare Tax starts above $200,000, which is
// the slider's maximum, so it never applies here.

// Each bracket's upper limit. Tax is progressive: each rate applies only to
// the slice of taxable income that falls inside that bracket.
const FEDERAL_BRACKETS = [
    { upTo: 12400, rate: 0.10 },
    { upTo: 50400, rate: 0.12 },
    { upTo: 105700, rate: 0.22 },
    { upTo: 201775, rate: 0.24 },
    { upTo: 256225, rate: 0.32 },
    { upTo: 640600, rate: 0.35 },
    { upTo: Infinity, rate: 0.37 }
];

// Always 2 decimals, always commas (e.g. 12,400.00 and 46.70)
const money = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});
// Whole dollars for the slider readout (e.g. 200,000)
const wholeDollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

const MAX_SALARY = 200000;
const ANNOUNCE_DELAY_MS = 750;

export default class TaxCalculator extends LightningElement {
    salary = 0;
    resultsAnnouncement = '';
    announceTimer;

    updateSalary(event) {
        // Slider values arrive as strings; store a number
        this.setSalary(Number(event.target.value) || 0);
    }

    handleTypedSalary(event) {
        const input = event.target;
        const raw = event.detail.value;
        // Only accept complete, in-range numbers; lightning-input shows its own error message otherwise
        if (raw === '' || raw === null || !input.checkValidity()) {
            return;
        }
        this.setSalary(Number(raw));
    }

    setSalary(value) {
        this.salary = Math.min(Math.max(Math.round(value), 0), MAX_SALARY);
        this.queueAnnouncement();
    }

    // Wait until the value settles so screen readers hear one summary, not one per step
    queueAnnouncement() {
        clearTimeout(this.announceTimer);
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        this.announceTimer = setTimeout(() => {
            this.resultsAnnouncement =
                `For a gross salary of $${this.formattedSalary}, estimated take-home pay is ` +
                `$${this.yearlyRoundedPay} per year, or $${this.biWeeklyPay} bi-weekly.`;
        }, ANNOUNCE_DELAY_MS);
    }

    disconnectedCallback() {
        clearTimeout(this.announceTimer);
    }

    // Spoken value for the slider, e.g. "$50,000" instead of "50000"
    get sliderValueText() {
        return `$${this.formattedSalary}`;
    }

    get federalTaxAmount() {
        // Federal tax applies only to income above the standard deduction
        const taxableIncome = Math.max(0, this.salary - STANDARD_DEDUCTION);
        let tax = 0;
        let lowerLimit = 0;
        for (const bracket of FEDERAL_BRACKETS) {
            if (taxableIncome <= lowerLimit) {
                break;
            }
            const taxableInBracket = Math.min(taxableIncome, bracket.upTo) - lowerLimit;
            tax += taxableInBracket * bracket.rate;
            lowerLimit = bracket.upTo;
        }
        return tax;
    }

    get socialSecurityAmount() {
        return Math.min(this.salary, SOCIAL_SECURITY_WAGE_BASE) * SOCIAL_SECURITY_RATE;
    }

    get medicareAmount() {
        return this.salary * MEDICARE_RATE;
    }

    get netYearlyAmount() {
        return this.salary - this.federalTaxAmount - this.socialSecurityAmount - this.medicareAmount;
    }

    // Formatted values used by the template (names match the existing HTML)
    get formattedSalary() {
        return wholeDollars.format(this.salary);
    }
    get federalWithholdings() {
        return money.format(this.federalTaxAmount);
    }
    get socialSecurityWithholdings() {
        return money.format(this.socialSecurityAmount);
    }
    get medicareWitholdings() {
        return money.format(this.medicareAmount);
    }
    get yearlyRoundedPay() {
        return money.format(this.netYearlyAmount);
    }
    get sixMonthsPay() {
        return money.format(this.netYearlyAmount / 2);
    }
    get monthlyPay() {
        return money.format(this.netYearlyAmount / 12);
    }
    get biWeeklyPay() {
        return money.format(this.netYearlyAmount / 26);
    }
}
