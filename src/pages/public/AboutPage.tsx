import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { IMAGES } from '../../data/constants';

export const AboutPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-sm font-medium text-[#0F6A43]">About the Initiative</p>
        <h1 className="mt-2 max-w-2xl font-display text-4xl font-bold tracking-tight text-balance text-[#122019]">
          Practical coordination for a cleaner, cooler Karachi.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E6056]">
          Saaf Karachi brings residents, neighborhood volunteers, collection truck drivers, and
          municipal administrators into one shared workspace. Instead of unverified complaints, every
          report includes photographic evidence, pinned coordinates, and a clear status timeline.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-[#DDE4DF] bg-white">
            <SafeImage
              src={IMAGES.afterClean}
              alt="Clean freshly swept neighborhood corner in Karachi"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="p-5">
              <h2 className="font-display text-lg font-semibold text-[#122019]">
                Before & after accountability
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4E6056]">
                Every completed volunteer task records completion notes and after-cleanup photography
                visible directly to the citizen who reported the issue and to administrators.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#DDE4DF] bg-white">
            <SafeImage
              src={IMAGES.volunteers}
              alt="Volunteers coordinating neighborhood cleanup in Karachi"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="p-5">
              <h2 className="font-display text-lg font-semibold text-[#122019]">
                Advance truck departure alerts
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4E6056]">
                Drivers select their assigned sector and start a trip with one tap. Only citizens
                registered in that sector receive an advance notification so waste is ready on time.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-[#DDE4DF] pt-10">
          <h2 className="font-display text-2xl font-bold text-[#122019]">
            How the four roles fit together
          </h2>
          <div className="mt-6 overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Core Responsibilities</th>
                  <th className="px-5 py-3">Account Creation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECE8]">
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-[#122019]">Citizen</td>
                  <td className="px-5 py-3.5 text-[#4E6056]">
                    Submit garbage reports, track status timelines, check heat-safety locations, and
                    receive area truck alerts.
                  </td>
                  <td className="px-5 py-3.5 text-[#4E6056]">Self-registration</td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-[#122019]">Volunteer</td>
                  <td className="px-5 py-3.5 text-[#4E6056]">
                    Browse pending tasks, claim reports atomically, update progress, and submit
                    after-cleanup photos.
                  </td>
                  <td className="px-5 py-3.5 text-[#4E6056]">Self-registration</td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-[#122019]">Driver</td>
                  <td className="px-5 py-3.5 text-[#4E6056]">
                    View assigned truck, select target sector, start trip to send alerts, and
                    complete or cancel active trips.
                  </td>
                  <td className="px-5 py-3.5 text-[#4E6056]">Admin provisioned only</td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-[#122019]">Admin</td>
                  <td className="px-5 py-3.5 text-[#4E6056]">
                    Moderate reports, verify cleanups, manage users, trucks, areas, and water/shade
                    map locations.
                  </td>
                  <td className="px-5 py-3.5 text-[#4E6056]">Trusted admin setup</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
          >
            Create Citizen or Volunteer Account
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/login"
            className="text-sm font-semibold text-[#0F6A43] hover:underline"
          >
            Already have an account? Sign in
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
};
