'use client'

import { useState } from 'react'
import { PhotoIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'
import { usePreOrderStore } from '@/app/stores/preOrderStore'
import BackButton from '@/app/ui/back-button'
import StepAlert from '@/app/ui/step-alert'
import { type MeasurementData } from '@/app/lib/definitions'
import { PreOrdersService } from '@/app/services/preOrders.service'
import { useMutation } from '@tanstack/react-query'
import _ from 'lodash'
import { measurementFields } from '@/app/lib/utils'
import { getErrorMessage } from '@/app/lib/api/errorHandler'
import { logger } from '@/app/lib/logger'

const half = Math.ceil(measurementFields.length / 2)
const measurementColumns = [
	measurementFields.slice(0, half),
	measurementFields.slice(half),
]

export default function Confirmation() {
	const router = useRouter()
	const {
		id,
		gender,
		height,
		weight,
		frontImage,
		sideImage,
		measurementData,
		setMeasurements,
	} = usePreOrderStore()

	const {
		mutate: mutateMeasurements,
		isError,
		error: saveError,
		isPending,
	} = useMutation({
		mutationFn: PreOrdersService.updateMeasurements,
		onError: (err) => {
			logger.error('Measurement save error:', err)
		},
	})

	const [isEditing, setIsEditing] = useState(false)
	const [tempMeasurements, setTempMeasurements] = useState<MeasurementData>(
		measurementData as MeasurementData
	)

	// What the customer typed, per path, so a blank or invalid entry is shown
	// as an error instead of silently becoming 0 cm.
	const [inputs, setInputs] = useState<Record<string, string>>({})
	const invalidPaths = Object.entries(inputs)
		.filter(([, v]) => !(Number(v) > 0) || v.trim() === '')
		.map(([path]) => path)

	const handleMeasurementChange = (path: string, value: string) => {
		setInputs((prev) => ({ ...prev, [path]: value }))
		const parsed = Number(value)
		if (value.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) return
		setTempMeasurements((prev) => _.set(_.cloneDeep(prev), path, parsed))
	}

	const saveMeasurements = () => {
		if (invalidPaths.length > 0) return
		setMeasurements(tempMeasurements)
		mutateMeasurements({
			id,
			gender,
			height,
			weight,
			frontImage,
			sideImage,
			createdAt: null,
			measurementData: tempMeasurements,
		})
		setInputs({})
		setIsEditing(false)
	}

	return (
		<div className="w-64 md:w-458 lg:w-856 mx-auto min-h-[calc(100lvh-160px)] flex flex-col justify-between items-center gap-2 text-center relative">
			<BackButton href="/orders/instructions" />
			<header className="w-full relative">
				<h1 className="font-bold text-2xl mb-5">
					Preview Your Measurements
				</h1>
			</header>

			<section className="w-full text-start text-sm lg:text-base">
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
					<div className="relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-300">
						{frontImage ? (
							<img
								src={frontImage}
								alt="Front view"
								className="w-full h-full object-contain"
							/>
						) : (
							<div className="absolute inset-0 flex flex-col items-center justify-center">
								<PhotoIcon className="w-12 h-12 text-gray-400 mb-2" />
								<span className="text-gray-500">
									Front view
								</span>
							</div>
						)}
					</div>

					<div className="relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-300">
						{sideImage ? (
							<img
								src={sideImage}
								alt="Side view"
								className="w-full h-full object-contain"
							/>
						) : (
							<div className="absolute inset-0 flex flex-col items-center justify-center">
								<PhotoIcon className="w-12 h-12 text-gray-400 mb-2" />
								<span className="text-gray-500">Side view</span>
							</div>
						)}
					</div>
				</div>

				<div className="bg-white rounded-lg shadow-md p-4 m-6">
					<h2 className="md:text-lg font-semibold">Your Details</h2>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-gray-700">
						<div>
							<span className="font-medium">Gender:</span>{' '}
							{gender ?? '-'}
						</div>
						<div>
							<span className="font-medium">Height:</span>{' '}
							{height != null ? `${height} cm` : '-'}
						</div>
						<div>
							<span className="font-medium">Weight:</span>{' '}
							{weight != null ? `${weight.toFixed(1)} kg` : '-'}
						</div>
					</div>
				</div>

				{/* Measurements */}
				<div className="bg-white rounded-lg shadow-md p-6">
					<div className="flex justify-between items-center mb-4">
						<h2 className="md:text-lg font-semibold">
							Body Measurements (cm)
						</h2>
						{!isEditing ? (
							<button
								onClick={() => {
									setTempMeasurements(
										measurementData as MeasurementData
									)
									setInputs({})
									setIsEditing(true)
								}}
								className="text-blue-600 hover:text-blue-800">
								Edit
							</button>
						) : (
							<button
								onClick={saveMeasurements}
								disabled={invalidPaths.length > 0}
								className="text-green-600 hover:text-green-800 disabled:text-gray-400 disabled:cursor-not-allowed flex items-center">
								<CheckCircleIcon className="w-5 h-5 mr-1" />
								Save
							</button>
						)}
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						{measurementColumns.map((column, c) => (
							<div key={c} className="space-y-3">
								{column.map(({ label, path }) => (
									<MeasurementField
										key={path}
										label={label}
										editing={isEditing}
										invalid={invalidPaths.includes(path)}
										input={inputs[path]}
										value={_.get(
											isEditing
												? tempMeasurements
												: measurementData,
											path,
											0
										)}
										onChange={(v) =>
											handleMeasurementChange(path, v)
										}
									/>
								))}
							</div>
						))}
					</div>
					{isEditing && invalidPaths.length > 0 && (
						<p className="mt-3 text-sm text-red-600">
							Enter a measurement in cm greater than 0 before saving.
						</p>
					)}
				</div>
			</section>

			{isError && (
				<div className="w-full mt-4">
					<StepAlert>
						{getErrorMessage(
							saveError,
							'Unable to save measurements. Please try again.',
						)}
					</StepAlert>
				</div>
			)}

		<footer className="w-full mt-8">
			<div className="w-full flex justify-end">
				<button
					onClick={() => router.push('/orders/details')}
					disabled={isEditing || isPending}
					className="w-full h-14 rounded-lg border-2 flex justify-center items-center transition-all ease-in-out bg-black text-white border-black hover:bg-radial-circle hover:from-gray-700 hover:to-gray-900 hover:tracking-widest hover:shadow-gray-700 hover:shadow-lg disabled:bg-gray-300 disabled:text-gray-500 disabled:border-gray-300 disabled:cursor-not-allowed">
					Confirm and Continue
				</button>
			</div>
		</footer>
		</div>
	)
}

function MeasurementField({
	label,
	value,
	input,
	invalid,
	editing,
	onChange,
}: {
	label: string
	value: number
	input?: string
	invalid?: boolean
	editing: boolean
	onChange: (value: string) => void
}) {
	return (
		<div className="flex justify-between items-center">
			<span className="text-gray-700 capitalize">{label}</span>
			{editing ? (
				<input
					type="number"
					value={input ?? value}
					onChange={(e) => onChange(e.target.value)}
					min="1"
					aria-invalid={invalid}
					className={`w-20 px-2 py-1 border rounded text-right ${invalid ? 'border-red-500' : ''}`}
					step="0.1"
				/>
			) : (
				<span className="font-medium">{value.toFixed(1)} cm</span>
			)}
		</div>
	)
}
