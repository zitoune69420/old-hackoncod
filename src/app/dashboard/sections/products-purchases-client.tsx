"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { DiscordUser, Vente, ProductsPurchasesClientProps } from "@/types/products-purchases";
import { useTranslations } from "@/hooks/use-translations";

export function ProductsPurchasesClient({ session }: ProductsPurchasesClientProps) {
	const t = useTranslations("purchases");
	const [ventes, setVentes] = useState<Vente[]>([]);
	const [loading, setLoading] = useState(true);
	const [isInitialLoad, setIsInitialLoad] = useState(true);
	const [openInfoDialog, setOpenInfoDialog] = useState(false);
	const [selectedVente, setSelectedVente] = useState<Vente | null>(null);
	const [loadingDiscordInfo, setLoadingDiscordInfo] = useState<Set<string>>(new Set());

	// Charger les informations Discord progressivement pour une vente
	const loadDiscordInfoForVente = useCallback(async (vente: Vente) => {
		const venteIdStr = String(vente.id);
		if (loadingDiscordInfo.has(venteIdStr)) return;
		
		setLoadingDiscordInfo(prev => new Set(prev).add(venteIdStr));
		
		try {
			// Récupérer les infos Discord
			const [sellerInfo, buyerInfo] = await Promise.all([
				populateDiscordInfo(vente.selled_by),
				vente.buy_by ? populateDiscordInfo(vente.buy_by) : null
			]);

			// Mettre à jour la vente avec les infos Discord
			setVentes(prev => prev.map(v => 
				v.id === vente.id 
					? { ...v, sellerInfo: sellerInfo || undefined, buyerInfo: buyerInfo || undefined }
					: v
			));
		} catch (error) {
			console.error(`Error loading Discord info for vente ${vente.id}:`, error);
		} finally {
			setLoadingDiscordInfo(prev => {
				const next = new Set(prev);
				next.delete(venteIdStr);
				return next;
			});
		}
	}, [loadingDiscordInfo]);

	useEffect(() => {
		if (!session?.user?.id) {
			setLoading(false);
			setIsInitialLoad(false);
			return;
		}

		const fetchPurchases = async () => {
			try {
				setLoading(true);
				setIsInitialLoad(true);
				
				const response = await fetch(`https://api-hackoncod.vercel.app/api/ventes/buyer/${session.user.id}`);
				if (!response.ok) throw new Error("Erreur de chargement");
				const data = await response.json();

				// Afficher les premières ventes immédiatement
				if (data.length > 0) {
					const firstBatch = data.slice(0, 5);
					setVentes(firstBatch);
					setIsInitialLoad(false);
					
					// Charger le reste progressivement
					if (data.length > 5) {
						const remainingVentes = data.slice(5);
						remainingVentes.forEach((vente: Vente, index: number) => {
							setTimeout(() => {
								setVentes(prev => {
									if (prev.find(v => v.id === vente.id)) return prev;
									return [...prev, vente];
								});
							}, (index + 1) * 50);
						});
					}
					
					// Charger les informations Discord progressivement pour chaque vente
					data.forEach((vente: Vente, index: number) => {
						setTimeout(() => {
							loadDiscordInfoForVente(vente);
						}, index * 100); // Délai progressif pour éviter de surcharger
					});
				} else {
					setVentes([]);
					setIsInitialLoad(false);
				}
			} catch (error) {
				toast.error(t("toasts.errorLoading"));
				setIsInitialLoad(false);
			} finally {
				setLoading(false);
			}
		};

		fetchPurchases();
	}, [session?.user?.id, loadDiscordInfoForVente, t]);

	const populateDiscordInfo = async (userId: string): Promise<DiscordUser | null> => {
		try {
			const response = await fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${userId}`);
			if (!response.ok) {
				return null;
			}

			const discordData = await response.json();
			return {
				id: discordData.id,
				username: discordData.username,
				global_name: discordData.global_name,
				avatar: discordData.avatar,
				discriminator: discordData.raw?.discriminator || "0",
				created_at: discordData.created_at,
				accent_color: discordData.accent_color,
				banner: discordData.banner,
				badges: discordData.badges,
				raw: discordData.raw
			};
		} catch (error) {
			return null;
		}
	};

	const openInfo = async (vente: Vente) => {
		// Charger les détails complets si pas déjà chargés
		if (!vente.compte && !vente.cheat) {
			try {
				const venteDetailsResponse = await fetch(`https://api-hackoncod.vercel.app/api/ventes/${vente.id}`);
				if (venteDetailsResponse.ok) {
					const detailsData = await venteDetailsResponse.json();
					setVentes(prev => prev.map(v => 
						v.id === vente.id ? { ...v, ...detailsData } : v
					));
					setSelectedVente({ ...vente, ...detailsData });
				} else {
					setSelectedVente(vente);
				}
			} catch (error) {
				setSelectedVente(vente);
			}
		} else {
			setSelectedVente(vente);
		}
		setOpenInfoDialog(true);
	};

	// Afficher la structure statique immédiatement, même pendant le chargement
	const showSkeletons = loading && isInitialLoad;

	return (
		<div className="space-y-6">
			{/* Structure statique affichée immédiatement */}
			<Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
				<CardHeader>
					<CardTitle>{t("listTitle")}</CardTitle>
				</CardHeader>
				<CardContent>
					{showSkeletons ? (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>{t("tableHeaders.id")}</TableHead>
									<TableHead>{t("tableHeaders.title")}</TableHead>
									<TableHead>{t("tableHeaders.type")}</TableHead>
									<TableHead>{t("tableHeaders.price")}</TableHead>
									<TableHead>{t("tableHeaders.seller")}</TableHead>
									<TableHead>{t("tableHeaders.buyer")}</TableHead>
									<TableHead>{t("tableHeaders.date")}</TableHead>
									<TableHead>{t("tableHeaders.status")}</TableHead>
									<TableHead className="text-right">{t("tableHeaders.actions")}</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{Array.from({ length: 5 }).map((_, i) => (
									<TableRow key={`skeleton-${i}`}>
										<TableCell><Skeleton className="h-4 w-12" /></TableCell>
										<TableCell><Skeleton className="h-4 w-32" /></TableCell>
										<TableCell><Skeleton className="h-5 w-16" /></TableCell>
										<TableCell><Skeleton className="h-4 w-16" /></TableCell>
										<TableCell><Skeleton className="h-4 w-24" /></TableCell>
										<TableCell><Skeleton className="h-4 w-24" /></TableCell>
										<TableCell><Skeleton className="h-4 w-20" /></TableCell>
										<TableCell><Skeleton className="h-5 w-16" /></TableCell>
										<TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					) : ventes.length === 0 ? (
						<div className="text-center py-8">
							<p className="text-muted-foreground">{t("noPurchases")}</p>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>{t("tableHeaders.id")}</TableHead>
									<TableHead>{t("tableHeaders.title")}</TableHead>
									<TableHead>{t("tableHeaders.type")}</TableHead>
									<TableHead>{t("tableHeaders.price")}</TableHead>
									<TableHead>{t("tableHeaders.seller")}</TableHead>
									<TableHead>{t("tableHeaders.buyer")}</TableHead>
									<TableHead>{t("tableHeaders.date")}</TableHead>
									<TableHead>{t("tableHeaders.status")}</TableHead>
									<TableHead className="text-right">{t("tableHeaders.actions")}</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{ventes.map((vente) => (
									<TableRow key={vente.id} className="hover:bg-neutral-200 dark:hover:bg-neutral-900/50">
										<TableCell className="font-mono text-sm">#{vente.id}</TableCell>
										<TableCell>
											<div className="max-w-[200px]">
												<div className="font-medium truncate">{vente.title}</div>
												{vente.notes && (
													<div className="text-xs text-muted-foreground truncate">
														{vente.notes}
													</div>
												)}
											</div>
										</TableCell>
										<TableCell>
											<Badge variant={vente.type === 'compte' ? 'default' : 'secondary'} className={vente.type === 'compte' ? '' : 'px-3.5'}>
												{vente.type === 'compte' ? t("types.account") : t("types.cheat")}
											</Badge>
										</TableCell>
										<TableCell>
											<span className="font-bold text-green-500">{vente.price}€</span>
										</TableCell>
										<TableCell>
											{loadingDiscordInfo.has(String(vente.id)) ? (
												<div className="flex items-center gap-2">
													<Skeleton className="w-6 h-6 rounded-full" />
													<Skeleton className="h-4 w-20" />
												</div>
											) : vente.sellerInfo ? (
												<div className="flex items-center gap-2">
													{vente.sellerInfo.avatar && (
														<img
															src={vente.sellerInfo.avatar.link}
															alt="Avatar seller"
															className="w-6 h-6 rounded-full"
														/>
													)}
													<div className="min-w-0">
														<div className="text-sm font-medium truncate">
															{vente.sellerInfo.global_name || vente.sellerInfo.username}
														</div>
													</div>
												</div>
											) : (
												<span className="text-sm">{vente.selled_by}</span>
											)}
										</TableCell>
										<TableCell>
											{loadingDiscordInfo.has(String(vente.id)) ? (
												<div className="flex items-center gap-2">
													<Skeleton className="w-6 h-6 rounded-full" />
													<Skeleton className="h-4 w-20" />
												</div>
											) : vente.buyerInfo ? (
												<div className="flex items-center gap-2">
													{vente.buyerInfo.avatar && (
														<img
															src={vente.buyerInfo.avatar.link}
															alt="Avatar buyer"
															className="w-6 h-6 rounded-full"
														/>
													)}
													<div className="min-w-0">
														<div className="text-sm font-medium truncate">
															{vente.buyerInfo.global_name || vente.buyerInfo.username}
														</div>
													</div>
												</div>
											) : vente.buy_by ? (
												<span className="text-sm">{vente.buy_by}</span>
											) : (
												<span className="text-sm text-muted-foreground">-</span>
											)}
										</TableCell>
										<TableCell>
											<span className="text-sm">
												{new Date(vente.date).toLocaleDateString('fr-FR', {
													day: '2-digit',
													month: '2-digit',
													year: '2-digit'
												})}
											</span>
										</TableCell>
										<TableCell>
											{vente.buy_by ? (
												<Badge variant="default" className="bg-green-500/20 text-green-400 border-green-500/30">
													{t("status.buyed")}
												</Badge>
											) : (
												<Badge variant="outline" className="text-yellow-500 border-yellow-500/30">
													{t("status.pending")}
												</Badge>
											)}
										</TableCell>
										<TableCell className="text-right">
											<Button
												variant="outline"
												size="icon"
												onClick={() => openInfo(vente)}
												className="h-8 w-8 p-0"
											>
												<MagnifyingGlassIcon className="h-4 w-4" />
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={openInfoDialog} onOpenChange={setOpenInfoDialog}>
				<DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-3">
							{selectedVente?.title}
							<Badge variant={selectedVente?.type === 'compte' ? 'default' : 'secondary'}>
								{selectedVente?.type === 'compte' ? t("types.account") : t("types.cheat")}
							</Badge>
						</DialogTitle>
					</DialogHeader>

					{selectedVente && (
						<div className="space-y-6">
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label className="text-sm font-medium text-muted-foreground">{t("dialog.price")}</Label>
									<p className="text-2xl font-bold text-green-500">{selectedVente.price}€</p>
								</div>
								<div className="space-y-2">
									<Label className="text-sm font-medium text-muted-foreground">{t("dialog.dateOfPurchase")}</Label>
									<p className="text-sm pt-1">
										{new Date(selectedVente.date).toLocaleDateString('fr-FR', {
											year: 'numeric',
											month: 'long',
											day: 'numeric',
											hour: '2-digit',
											minute: '2-digit'
										})}
									</p>
								</div>
							</div>

							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-3">
									<Label className="text-sm font-medium text-muted-foreground">{t("dialog.seller")}</Label>
									{selectedVente.sellerInfo ? (
										<div className="flex items-center gap-3 p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
											{selectedVente.sellerInfo.avatar && (
												<img
													src={selectedVente.sellerInfo.avatar.link}
													alt="Avatar seller"
													className="w-10 h-10 rounded-full"
												/>
											)}
											<div>
												<div className="font-medium">{selectedVente.sellerInfo.global_name || selectedVente.sellerInfo.username}</div>
												<div className="text-xs text-muted-foreground">{selectedVente.sellerInfo.id}</div>
											</div>
										</div>
									) : (
										<div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
											<div className="text-sm">{selectedVente.selled_by}</div>
										</div>
									)}
								</div>

								<div className="space-y-3">
									<Label className="text-sm font-medium text-muted-foreground">{t("dialog.buyer")}</Label>
									{selectedVente.buyerInfo ? (
										<div className="flex items-center gap-3 p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
											{selectedVente.buyerInfo.avatar && (
												<img
													src={selectedVente.buyerInfo.avatar.link}
													alt="Avatar buyer"
													className="w-10 h-10 rounded-full"
												/>
											)}
											<div>
												<div className="font-medium">{selectedVente.buyerInfo.global_name || selectedVente.buyerInfo.username}</div>
												<div className="text-xs text-muted-foreground">{selectedVente.buyerInfo.id}</div>
											</div>
										</div>
									) : selectedVente.buy_by ? (
										<div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
											<div className="text-sm">{selectedVente.buy_by}</div>
										</div>
									) : (
										<div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
											<div className="text-sm text-muted-foreground">{t("dialog.notSold")}</div>
										</div>
									)}
								</div>
							</div>

							{/* Notes */}
							{selectedVente.notes && (
								<div className="space-y-3">
									<Label className="text-sm font-medium text-muted-foreground">{t("dialog.notes")}</Label>
									<div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
										<p className="text-sm">{selectedVente.notes}</p>
									</div>
								</div>
							)}

							{/* Détails selon le type */}
							{selectedVente.type === 'compte' && selectedVente.compte && (
								<div className="space-y-3">
									<h3 className="text-sm font-medium text-muted-foreground">{t("dialog.accountDetails")}</h3>

									<div className="grid grid-cols-2 gap-4 bg-neutral-900/50 p-4 rounded-lg border border-neutral-800">
										<div className="space-y-1">
											<p className="text-sm font-mono font-bold">{selectedVente.compte.email}</p>
											<Label className="text-xs text-muted-foreground">{t("dialog.email")}</Label>
										</div>
										<div className="space-y-1">
											<p className="text-sm font-bold">{selectedVente.compte.login}</p>
											<Label className="text-xs text-muted-foreground">{t("dialog.login")}</Label>
										</div>
										<div className="space-y-1">
											<p className="text-sm font-mono font-bold">{selectedVente.compte.old_mdp}</p>
											<Label className="text-xs text-muted-foreground">{t("dialog.oldPassword")}</Label>
										</div>
										<div className="space-y-1">
											<p className="text-sm font-mono font-bold">{selectedVente.compte.new_mdp}</p>
											<Label className="text-xs text-muted-foreground">{t("dialog.newPassword")}</Label>
										</div>
									</div>

									<div className="bg-neutral-900/50 p-4 rounded-lg border border-neutral-800 space-y-3">
										<div className="grid grid-cols-3 gap-4">
											<div className="space-y-1">
												<p className="text-sm font-bold">{selectedVente.compte.level}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.level")}</Label>
											</div>
											<div className="space-y-1">
												<p className="text-sm font-bold text-green-500">{selectedVente.compte.balance}€</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.balance")}</Label>
											</div>
											<div className="space-y-1">
												<p className="text-sm font-bold">{selectedVente.compte.two_fa ? t("dialog.activated") : t("dialog.disabled")}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.twoFA")}</Label>
											</div>
										</div>

										<div className="grid grid-cols-3 gap-4">
											<div className="space-y-1 col-span-1">
												<p className="text-sm font-bold">{selectedVente.compte.country}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.country")}</Label>
											</div>
											<div className="space-y-1 col-span-1">
												<p className="text-sm font-bold">{selectedVente.compte.region}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.region")}</Label>
											</div>
										</div>

										<div className="grid grid-cols-3 gap-4">
											<div className="space-y-1">
												<p className="text-sm font-bold">{selectedVente.compte.friends}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.friends")}</Label>
											</div>
											<div className="space-y-1">
												<p className="text-sm font-bold">{selectedVente.compte.total_games}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.games")}</Label>
											</div>
											<div className="space-y-1">
												<p className="text-sm font-bold">{selectedVente.compte.total_skins}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.skins")}</Label>
											</div>
										</div>
									</div>

									<div className="bg-neutral-900/50 p-4 rounded-lg border border-neutral-800">
										<div className="space-y-1">
											<p className="text-sm font-bold">{selectedVente.compte.secret}</p>
											<Label className="text-xs text-muted-foreground">{t("dialog.secretQuestion")}</Label>
										</div>

										<div className="grid grid-cols-2 gap-4 mt-4">
											<div className="space-y-1">
												<p className="text-sm font-bold">
													{selectedVente.compte.last_activity ?
														new Date(selectedVente.compte.last_activity).toLocaleDateString('fr-FR') :
														t("dialog.unknown")
													}
												</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.lastActivity")}</Label>
											</div>
											<div className="space-y-1">
												<p className="text-sm font-bold">
													{selectedVente.compte.register_date ?
														new Date(selectedVente.compte.register_date).toLocaleDateString('fr-FR') :
														t("dialog.unknown")
													}
												</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.registrationDate")}</Label>
											</div>
										</div>
									</div>

									<div className="bg-neutral-900/50 p-4 rounded-lg border border-neutral-800">
										<div className="space-y-1">
											<p className="text-sm font-bold">{selectedVente.compte.origin}</p>
											<Label className="text-xs text-muted-foreground">{t("dialog.origin")}</Label>
										</div>
									</div>
								</div>
							)}

							{selectedVente.type === 'cheat' && selectedVente.cheat && (
								<div className="space-y-3">
									<h3 className="text-sm font-medium text-muted-foreground">{t("dialog.cheatDetails")}</h3>

									<div className="bg-neutral-900/50 p-4 rounded-lg border border-neutral-800">
										<div className="grid grid-cols-3 gap-4">
											<div className="space-y-1 col-span-2">
												<p className="text-sm font-mono font-bold">
													{selectedVente.cheat.cheat_key}
												</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.activationKey")}</Label>
											</div>
											<div className="space-y-1 col-span-1">
												<p className="text-sm font-bold">{selectedVente.cheat.review ? t("dialog.positive") : t("dialog.negative")}</p>
												<Label className="text-xs text-muted-foreground">{t("dialog.review")}</Label>
											</div>
										</div>

										<div className="space-y-1 mt-2">
											<a
												href={selectedVente.cheat.link}
												target="_blank"
												rel="noopener noreferrer"
												className="text-sm hover:underline break-all font-bold"
											>
												{selectedVente.cheat.link}
											</a>
											<Label className="text-xs text-muted-foreground">{t("dialog.downloadLink")}</Label>
										</div>
									</div>

									<div className="bg-neutral-900/50 p-4 rounded-lg border border-neutral-800 space-y-1">
										<pre className="text-sm text-neutral-200 whitespace-pre-wrap">{selectedVente.cheat.help}</pre>
										<Label className="text-xs text-muted-foreground">{t("dialog.helpInstructions")}</Label>
									</div>
								</div>
							)}
						</div>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}
