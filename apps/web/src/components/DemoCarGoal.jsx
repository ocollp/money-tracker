import CarGoalView from './CarGoalView.jsx';
import { carGoal } from '../lib/carGoal.js';
import { DEMO_CAR } from '../lib/demoMode.js';

export default function DemoCarGoal() {
  const { people } = carGoal(DEMO_CAR.price, DEMO_CAR.balances[0], DEMO_CAR.balances[1], DEMO_CAR.owners);
  return (
    <CarGoalView
      title={DEMO_CAR.title}
      price={DEMO_CAR.price}
      people={people}
      ownOwner={DEMO_CAR.owners[0]}
      emojisByOwner={DEMO_CAR.emojisByOwner}
      emptyText=""
    />
  );
}
