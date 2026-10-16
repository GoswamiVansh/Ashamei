import './styles/index.css';
import { startAfterInitialPaint } from './utils/startAfterInitialPaint';

const root = document.getElementById('root')!;
startAfterInitialPaint(root.hasChildNodes(), () => {
  void import('./bootstrap').then(({ mountApp }) => mountApp(root));
});
