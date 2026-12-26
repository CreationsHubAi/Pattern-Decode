import React from "react";
import SiteHeader from "@/components/SiteHeader";

const UserNotRegisteredError = () => (
  <div className="min-h-screen bg-background">
    <SiteHeader showNew={false} />
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">Access restricted</h1>
      <div className="panel mt-6 p-5 sm:p-6">
        <p>You are not registered to use this app. Ask the app's administrator for access.</p>
        <p className="mt-4 text-[14.5px] text-muted-foreground">If you think this is a mistake:</p>
        <ul className="mt-1 list-disc pl-5 text-[14.5px] text-muted-foreground">
          <li>Check that you are logged in with the right account.</li>
          <li>Try logging out and back in.</li>
        </ul>
      </div>
    </div>
  </div>
);

export default UserNotRegisteredError;
