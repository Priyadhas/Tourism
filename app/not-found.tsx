import Image from "next/image";

import { ButtonLink } from "@/components/ui/button";
import { photo } from "@/lib/utils";

export default function NotFound() {
  return (
    <section className="on-dark relative isolate flex min-h-[80svh] items-center overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image
          src={photo("1469474968028-56623f02e42e", 2200)}
          alt="A walker standing on a rocky outcrop above a misty mountain valley"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="scrim-hero absolute inset-0" />
      </div>

      <div className="container-page py-32 text-center">
        <p className="eyebrow text-sand">Error 404</p>
        <h1 className="mx-auto mt-5 max-w-2xl text-[clamp(2.25rem,1.6rem+3vw,4rem)] leading-[1.05] text-white">
          This one is off the map
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-white/80">
          The page you were looking for has moved or never existed. The
          destinations, however, are all still where we left them.
        </p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/destinations" variant="coral" size="lg">
            Explore destinations
          </ButtonLink>
          <ButtonLink href="/" variant="light" size="lg">
            Back to home
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
