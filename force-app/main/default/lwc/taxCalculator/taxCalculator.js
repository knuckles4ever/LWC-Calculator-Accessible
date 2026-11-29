import { LightningElement } from 'lwc';

const SOCIAL_SECURITY_RATE = 0.062;
const MEDICARE_RATE = 0.0145;

// Each bracket's upper limit. Tax is progressive: each rate applies only to
// the slice of income that falls inside that bracket.
const FEDERAL_BRACKETS = [
    { upTo: 10275, rate: 0.10 },
    { upTo: 41775, rate: 0.12 },
    { upTo: 89075, rate: 0.22 },
    { upTo: 170050, rate: 0.24 },
    { upTo: 215950, rate: 0.32 },
    { upTo: 539900, rate: 0.35 },
    { upTo: Infinity, rate: 0.37 }
];

// Always 2 decimals, always commas (e.g. 12,400.00 and 46.70)
const money = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});
// Whole dollars for the slider readout (e.g. 200,000)
const wholeDollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export default class TaxCalculator extends LightningElement {
    salary = 0;

    updateSalary(event) {
        // Slider values arrive as strings; store a number
        this.salary = Number(event.target.value) || 0;
    }

    get federalTaxAmount() {
        let tax = 0;
        let lowerLimit = 0;
        for (const bracket of FEDERAL_BRACKETS) {
            if (this.salary <= lowerLimit) {
                break;
            }
            const taxableInBracket = Math.min(this.salary, bracket.upTo) - lowerLimit;
            tax += taxableInBracket * bracket.rate;
            lowerLimit = bracket.upTo;
        }
        return tax;
    }

    get socialSecurityAmount() {
        return this.salary * SOCIAL_SECURITY_RATE;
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
