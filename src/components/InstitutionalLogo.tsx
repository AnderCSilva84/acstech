import {useId,type CSSProperties} from 'react';
import '../styles/institutional-logo.css';
/** The original bitmap and its alpha/geometry are shared by both theme variants. */
export function InstitutionalLogo({className=''}:{className?:string}){
 const id='acs-contrast-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 return <><svg className="institutional-logo-defs" aria-hidden="true" focusable="false" width="0" height="0"><defs><filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="0.45" intercept="0.55"/><feFuncG type="linear" slope="0.4" intercept="0.62"/><feFuncB type="linear" slope="0.3" intercept="0.7"/><feFuncA type="identity"/></feComponentTransfer></filter></defs></svg><img className={`institutional-logo ${className}`} style={{'--acs-logo-contrast':`url(#${id})`} as CSSProperties} src="/acs-informatica-logo.png" alt="ACS Tecnologia"/></>;
}
