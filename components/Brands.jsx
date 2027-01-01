'use client';
import { Want } from './Shop';

export default function Brands({ brands }) {
  return <ul id="brands">{brands.map((b) => <li key={b.name}><Want value={b.name} title={b.name}>{b.image ? <img src={b.image} alt={b.name} width="160" height="78" loading="lazy" /> : b.name}</Want></li>)}</ul>;
}
