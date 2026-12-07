import { iconPaths } from "@/data/iconPaths";

function Icon({ name, sx, style, ...props }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="1em" height="1em" style={{ display: 'inline-block', fill: 'currentColor', flexShrink: 0, fontSize: sx?.fontSize || 24, ...style }} {...props}>{iconPaths[name].map((d, i) => <path key={i} d={d} />)}</svg>;
}
export const CarRentalSharpIcon = props => <Icon name="car" {...props} />;
export const SecuritySharpIcon = props => <Icon name="security" {...props} />;
export const ExploreSharpIcon = props => <Icon name="explore" {...props} />;
export const FireTruckSharpIcon = props => <Icon name="truck" {...props} />;
export const VolunteerActivismSharpIcon = props => <Icon name="hospitality" {...props} />;
