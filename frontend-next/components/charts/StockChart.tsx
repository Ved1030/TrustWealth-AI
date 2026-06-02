"use client";

import { useState, useMemo } from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { format, subDays, subMonths, subYears } from "date-fns";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../ui/Card";


interface Props {
  data: { date: string; price: number }[];
  symbol: string;
}


type RangeType =
  | "1D"
  | "1M"
  | "6M"
  | "1Y"
  | "5Y";


export const StockChart = ({ data, symbol }: Props) => {

  const [range, setRange] = useState<RangeType>("6M");


  // Filter data based on range

  const filteredData = useMemo(() => {

    const now = new Date();

    let cutoff = new Date();

    if (range === "1D") cutoff = subDays(now, 1);

    if (range === "1M") cutoff = subMonths(now, 1);

    if (range === "6M") cutoff = subMonths(now, 6);

    if (range === "1Y") cutoff = subYears(now, 1);

    if (range === "5Y") cutoff = subYears(now, 5);

    return data.filter(
      (d) => new Date(d.date) >= cutoff
    );

  }, [data, range]);


  // Reduce points for 5Y

  const processedData = useMemo(() => {

    if (range !== "5Y")
      return filteredData;

    const map = new Map();

    filteredData.forEach((d) => {

      const key = format(
        new Date(d.date),
        "yyyy-MM"
      );

      if (!map.has(key))
        map.set(key, d);

    });

    return Array.from(map.values());

  }, [filteredData, range]);


  // Tooltip

  const CustomTooltip = ({
    active,
    payload,
    label,
  }: any) => {

    if (
      active &&
      payload &&
      payload.length
    ) {

      return (

        <div className="
          bg-[#0B1220]
          border border-[#00E5FF]
          px-[12px]
          py-[8px]
          rounded-[8px]
        ">

          <div className="
            text-gray-400
            text-[12px]
          ">
            {format(
              new Date(label),
              "dd MMM yyyy"
            )}
          </div>

          <div className="
            text-[#00E5FF]
            text-[16px]
            font-semibold
          ">
            ₹{payload[0].value.toFixed(2)}
          </div>

        </div>

      );

    }

    return null;

  };


  return (

    <Card className="w-full h-[420px]">

      {/* Header */}

      <CardHeader className="
        flex
        flex-row
        justify-between
        items-center
        px-[20px]
        py-[12px]
      ">

        <CardTitle className="
          text-white
          text-[16px]
        ">
          {symbol} Price History
        </CardTitle>


        {/* Dropdown */}

        <select

          value={range}

          onChange={(e) =>
            setRange(
              e.target.value as RangeType
            )
          }

          className="
            border border-[#00E5FF]
            text-white
            text-[13px]
            px-[12px]
            py-[6px]
            rounded-[8px]
            outline-none
            cursor-pointer
          "

        >

          <option
            value="1D"
            className="bg-[#0B1220]"
          >
            Today
          </option>

          <option
            value="1M"
            className="bg-[#0B1220]"
          >
            Last 1 Month
          </option>

          <option
            value="6M"
            className="bg-[#0B1220]"
          >
            Last 6 Months
          </option>

          <option
            value="1Y"
            className="bg-[#0B1220]"
          >
            Last 1 Year
          </option>

          <option
            value="5Y"
            className="bg-[#0B1220]"
          >
            Last 5 Years
          </option>

        </select>

      </CardHeader>


      {/* Chart */}

      <CardContent className="h-[320px]">

        <ResponsiveContainer
          width="100%"
          height="100%"
        >

          <AreaChart
            data={processedData}
          >

            <defs>

              <linearGradient
                id="gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >

                <stop
                  offset="5%"
                  stopColor="#00E5FF"
                  stopOpacity={0.4}
                />

                <stop
                  offset="95%"
                  stopColor="#00E5FF"
                  stopOpacity={0}
                />

              </linearGradient>

            </defs>


            <CartesianGrid
              stroke="#1F2937"
              vertical={false}
              strokeDasharray="3 3"
            />


            {/* X Axis */}

            <XAxis

              dataKey="date"

              stroke="#6B7280"

              fontSize={12}

              tickLine={false}

              axisLine={false}

              minTickGap={40}

              tickFormatter={(date) => {

                const d =
                  new Date(date);

                if (range === "1D")
                  return format(
                    d,
                    "HH:mm"
                  );

                if (
                  range === "1M"
                )
                  return format(
                    d,
                    "dd MMM"
                  );

                if (
                  range === "6M"
                )
                  return format(
                    d,
                    "MMM yyyy"
                  );

                if (
                  range === "1Y"
                )
                  return format(
                    d,
                    "MMM yyyy"
                  );

                if (
                  range === "5Y"
                )
                  return format(
                    d,
                    "yyyy"
                  );

                return "";

              }}

            />


            {/* Y Axis */}

            <YAxis

              stroke="#6B7280"

              fontSize={12}

              tickFormatter={(v) =>
                `₹${v}`
              }

            />


            <Tooltip
              content={
                <CustomTooltip />
              }
            />


            <Area

              type="monotone"

              dataKey="price"

              stroke="#00E5FF"

              strokeWidth={2}

              fill="url(#gradient)"

              animationDuration={600}

            />

          </AreaChart>

        </ResponsiveContainer>

      </CardContent>

    </Card>

  );

};
