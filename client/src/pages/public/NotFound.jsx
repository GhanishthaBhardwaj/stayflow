import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';

export default function NotFound() {
  return (
    <div className="wrap py-24">
      <p className="eyebrow">404</p>
      <h1 className="serif text-[42px] leading-[1.08] mt-3 mb-6">This page does not exist.</h1>
      <Link to="/"><Button>Go home</Button></Link>
    </div>
  );
}
