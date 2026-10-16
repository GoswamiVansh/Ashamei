import Login from './Login';

// Keep every signup entry point on the same accessible, validated auth form.
export default function Signup() {
  return <Login defaultIsLogin={false} />;
}
