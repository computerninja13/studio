
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DollarSign, ExternalLink, Info } from "lucide-react";

export default function PaymentsPage() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">
          Pay Your Dues
        </h1>
      </div>
      <div className="max-w-2xl mx-auto space-y-8">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Info className="w-6 h-6 text-primary" />
              <div>
                <CardTitle className="text-xl font-bold font-headline">Payment Information</CardTitle>
                <CardDescription>
                  How to pay your annual association dues.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>
              Annual Dues are $300 and due prior to July 15th. Note: This does not apply to members of Silver Lake Park Association who have a different payment procedure in place.
            </p>
            <p>
              You can pay your dues securely online using our payment portal, powered by Autobooks. The preferred payment method is direct transfer from your bank account.  The other option is to pay with credit or debit card, for which the association will accrue a fee.  Specify "Dues" in the description.
            </p>
          </CardContent>
        </Card>

        <Card className="border-primary">
          <CardHeader>
             <div className="flex items-center gap-3">
                <DollarSign className="w-6 h-6 text-primary" />
                <div>
                    <CardTitle className="text-xl font-bold font-headline">Online Payment Portal</CardTitle>
                    <CardDescription>
                    Click the button below to proceed with your payment.
                    </CardDescription>
                </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              You will be redirected to a secure, third-party website to complete your payment. The Silver Lake Association does not store your payment information.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href="https://app.autobooks.co/pay/silver-lake-assoc-of-cannon-township" target="_blank">
                Pay Dues Now <ExternalLink className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
