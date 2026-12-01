import React from 'react';
import { useTranslation } from "react-i18next";
import {
  ClipboardList,
  ShieldCheck,
  List,
  HandHeart,
  Truck,
  KeyRound,
  PackageCheck,
  Camera,
} from "lucide-react";

const stepIcons = [
  ClipboardList,
  ShieldCheck,
  List,
  HandHeart,
  Truck,
  KeyRound,
  PackageCheck,
  Camera,
];

const HowItWorksPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="text-center text-3xl font-bold text-gray-900">
          {t("howItWorks.title")}
        </h1>
        <p className="mt-3 text-center text-base text-gray-600">
          {t("howItWorks.subtitle")}
        </p>

        <div className="mt-12 space-y-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
            const Icon = stepIcons[n - 1];
            return (
              <div
                key={n}
                className="flex gap-5 rounded border border-gray-200 bg-white p-5"
              >
                <div className="flex shrink-0 flex-col items-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded bg-green-700 text-sm font-bold text-white">
                    {n}
                  </span>
                  <div className="mt-2 flex h-8 w-8 items-center justify-center text-green-700">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    {t(`howItWorks.step${n}Title`)}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {t(`howItWorks.step${n}Desc`)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default HowItWorksPage;
