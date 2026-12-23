import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router';

type Variant = 'primary' | 'secondary' | 'quiet';

const base =
  'inline-flex items-center justify-center rounded-sheet px-6 text-xl font-bold no-underline transition-colors';
const variants: Record<Variant, string> = {
  primary: 'min-h-14 bg-action text-white hover:bg-ink',
  secondary: 'min-h-12 border-2 border-action bg-sheet text-action hover:bg-action-tint',
  quiet: 'min-h-12 bg-transparent text-action underline hover:bg-action-tint',
};

type CommonProps = { variant?: Variant };
type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { to?: undefined };
type LinkProps = CommonProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

function classes(variant: Variant, extra?: string) {
  return `${base} ${variants[variant]} ${extra ?? ''}`.trim();
}

export function Button(props: ButtonProps | LinkProps) {
  if (props.to !== undefined) {
    const { variant = 'primary', className, to, ...rest } = props;
    return <Link to={to} className={classes(variant, className)} {...rest} />;
  }
  const { variant = 'primary', className, ...rest } = props;
  return <button type="button" className={classes(variant, className)} {...rest} />;
}
