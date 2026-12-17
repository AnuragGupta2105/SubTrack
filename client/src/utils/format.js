export const categories = ['Streaming', 'Software', 'Gaming', 'Cloud', 'Utilities', 'Other']
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2
})
export const money = amount => currency.format(amount)
export const date = value => new Date(value).toLocaleDateString('en-GB', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'
})
export const cycle = row => row.billingCycle === 'annual' ? 'Yearly' : 'Monthly'
export const initials = name => name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()
