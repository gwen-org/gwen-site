/** Os ícones do app (@phosphor-icons/react) com a fonte de ícones que o site já carrega, sem dependência nova. */
const make = (name) => ({ size = 16, weight = 'regular', className = '', style, ...rest }) => (
  <i className={`${weight === 'bold' ? 'ph-bold' : weight === 'fill' ? 'ph-fill' : 'ph'} ph-${name} ${className}`} style={{ fontSize: size, lineHeight: 1, display: 'inline-block', ...style }} aria-hidden="true" {...rest} />
)
export const ArrowClockwise = make('arrow-clockwise')
export const ArrowSquareOut = make('arrow-square-out')
export const Cloud = make('cloud')
export const CloudSlash = make('cloud-slash')
export const Database = make('database')
export const HardDrive = make('hard-drive')
export const House = make('house')
export const Question = make('question')
export const WifiSlash = make('wifi-slash')
export const X = make('x')
