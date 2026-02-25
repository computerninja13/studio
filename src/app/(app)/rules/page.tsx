"use client";

import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { RuleAndTip } from "@/context/residents-context";

export default function RulesAndTipsPage() {
  const { firestore } = useFirebase();
  const rulesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rules') : null, [firestore]);
  const { data: rulesAndTips, isLoading, error } = useCollection<RuleAndTip>(rulesQuery);

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Rules & Tips - Troubleshooting</h1>
      </div>
      <div className="p-4 border rounded-md bg-muted">
        <h2 className="font-bold text-lg mb-2">Debug Information</h2>
        <p className="text-sm text-muted-foreground mb-4">Please copy the contents of the box below and paste it in the chat so I can diagnose the issue.</p>
        <pre className="p-4 bg-background rounded-md overflow-x-auto text-sm">
            {`isLoading: ${isLoading}\n\n`}
            {`error: ${error ? JSON.stringify(error, Object.getOwnPropertyNames(error), 2) : 'null'}\n\n`}
            {`data: ${JSON.stringify(rulesAndTips, null, 2)}`}
        </pre>
      </div>
    </>
  );
}
