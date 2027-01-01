'use client';
import { Want } from './Shop';
import { A } from './ui';

// A brand with products has its own page; for the others, the visitor asks for a quote.
export default function Brands({ brands }) {
  const inside = (b) => (b.image ? <img src={b.image} alt={b.name} width="160" height="78" loading="lazy" /> : b.name);
  return <ul id="brands">{brands.map((b) => <li key={b.name}>{b.path ? <A href={b.path} title={b.name}>{inside(b)}</A> : <Want value={b.name} title={b.name}>{inside(b)}</Want>}</li>)}</ul>;
}
