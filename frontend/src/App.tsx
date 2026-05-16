import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import FoodLog from './pages/FoodLog';
import Recipes from './pages/Recipes';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<FoodLog />} />
        <Route path="recipes" element={<Recipes />} />
      </Route>
    </Routes>
  );
}
